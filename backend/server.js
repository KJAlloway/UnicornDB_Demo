// ----------------------------------------------
// Import the Express library to create
// a web server that can handle HTTP requests.
// ----------------------------------------------
const express = require("express");
// ----------------------------------------------
// Import the Mongoose library so we can connect
// to a MongoDB database and define models/schemas.
// ----------------------------------------------
const mongoose = require("mongoose");

// Import the unicorn model to create and read unicorn documents
const UnicornModel = require("./models/unicorn")


// ----------------------------------------------
// Create an Express application instance.
// This "app" object will define routes (endpoints)
// and listen for incoming HTTP requests.
// ----------------------------------------------

const expressApplication = express();

// -----------------------------------------------
// Middleware: This built-in Express function tells 
// the server to automatically read JSON bodies
// from incoming POST and PUT requests.
// Without this line, req.body would be undefined
// -----------------------------------------------
expressApplication.use(express.json());

// -----------------------------------------------
// Serve static files from the "public" folder.
// This looks for files like "public/index.html"
// when someone visits http://localhost:3000/
// -----------------------------------------------
expressApplication.use(express.static("public"));


// ----------------------------------------------
// DATABASE CONNECTION SETUP
// ----------------------------------------------
// This string tells Mongoose how to connect to MongoDB.
//
// "mongodb://127.0.0.1:27017" means:
//   - Use the MongoDB protocol
//   - Connect to the local machine (127.0.0.1 is "localhost")
//   - Use the default MongoDB port 27017
//
// "/unicorns_api" at the end is the *database name*.
// If it does not exist yet, MongoDB will create it
// when we first write data.
// ----------------------------------------------
const mongoDbConnectionString =
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/unicorns_api";

// ----------------------------------------------
// Connect to MongoDB using Mongoose.
//
// mongoose.connect(...) returns a Promise.
// We use .then(...) for the "success" case
// and .catch(...) for the "error" case.
//
// This runs ONCE when the server starts.
// ----------------------------------------------
mongoose
    .connect(mongoDbConnectionString)
    .then(() => {
        console.log("Connected to MongoDB successfully");

        const PORT = process.env.PORT || 3000;
        expressApplication.listen(PORT, () => {
            console.log(`Unicorn API server is running on port ${PORT}`);
        });
    })
    .catch((connectionError) => {
        console.error("Error connecting to MongoDB:", connectionError);
        process.exit(1);
    });


// ----------------------------------------------------------
// POST /unicorns
//
// This endpoint creates a new unicorn in the database.
// The frontend client sends
// a JSON body with the unicorn's data, and we:
//
//   1. Read the data from request.body
//   2. Create a new Unicorn document in MongoDB
//   3. Return the created unicorn as JSON with status 201
//
// Example JSON body:
//
// {
//   "name": "Roooooodles",
//   "dob": "2012-05-01",
//   "loves": ["rainbows", "apple", "carrot"],
//   "weight": 120,
//   "vampires": 3,
//   "gender": "f",
//   "vaccinated": true
// }
// ----------------------------------------------------------
expressApplication.post("/unicorns", async (request, response) => {
    try {
        // -----------------------------------------------
        // 1. Extract fields from the incoming request body.
        //
        // request.body is populated because of
        // expressApplication.use(express.json())
        // -----------------------------------------------
        const {
            name,
            dob,
            loves,
            weight,
            vampires,
            gender,
            vaccinated,
        } = request.body;
        // -----------------------------------------------
        // 2. Basic validation: make sure I at least got a name
        // -----------------------------------------------
        if (!name) {
            return response
                .status(400) // Bad Request (Client sent invalid data)
                .json({ error: "Unicorn name is required." });
        }
        // -----------------------------------------------
        // 3. Build a new unicorn document using the model.
        //
        // Pass an object with the important fields.
        // Mongoose will ignore extra fields that are not
        // defined in the schema by default.
        // -----------------------------------------------
        const unicornToCreate = new UnicornModel({
            name: name,
            dob: dob,
            loves: loves,
            weight: weight,
            vampires: vampires,
            gender: gender,
            vaccinated: vaccinated,
        });
        // -----------------------------------------------
        // 4. Save the new unicorn to MongoDB.
        //
        // Because this is an asynchronous operation,
        // use "await". That means this line will pause
        // until MongoDB finishes the insert.
        // -----------------------------------------------
        const createdUnicorn = await unicornToCreate.save();
        // -----------------------------------------------
        // 5. Respond to the client with:
        //    - HTTP status 201 (Created)
        //    - The JSON representation of the new unicorn
        // -----------------------------------------------
        return response.status(201).json(createdUnicorn);
    } catch (creationError) {
        // -----------------------------------------------
        // 6. If something goes wrong (e.g., database error),
        //    log the error on the server and send a
        //    generic 500 (Internal Server Error) to the client.
        // -----------------------------------------------
        console.error("Error creating unicorn:", creationError);

        return response
            .status(500)
            .json({ error: "An error occurred while creating the unicorn." });
    }
});
// ----------------------------------------------------------
// GET /unicorns
// ----------------------------------------------------------
expressApplication.get("/unicorns", async (request, response) => {
    try {
        // 1. Start with an empty filter object.
        const mongoFilterObject = {};

        // 2. Read query parameters from the URL.
        const requestedName = request.query.name;
        const requestedLoves = request.query.loves;
        const requestedWeightGreaterThan = request.query.weightGreaterThan;
        const requestedWeightLessThan = request.query.weightLessThan;
        const requestedVampiresGreaterThan = request.query.vampiresGreaterThan;
        const requestedVaccinated = request.query.vaccinated;
        const requestedVampiresExists = request.query.vampiresExists;
        const requestedGender = request.query.gender;

        if (requestedName) {
            mongoFilterObject.name = requestedName;
        }

        if (requestedLoves) {
            const lovesArray = requestedLoves.split(",").map((item) => item.trim());
            mongoFilterObject.loves = { $all: lovesArray };
        }


        if (requestedWeightGreaterThan) {
            const numericMinWeight = Number(requestedWeightGreaterThan);

            if (!Number.isNaN(numericMinWeight)) {
                if (!mongoFilterObject.weight) {
                    mongoFilterObject.weight = {};
                }

                mongoFilterObject.weight.$gt = numericMinWeight;
            }
        }

        if (requestedWeightLessThan) {
            const numericMaxWeight = Number(requestedWeightLessThan);

            if (!Number.isNaN(numericMaxWeight)) {
                if (!mongoFilterObject.weight) {
                    mongoFilterObject.weight = {};
                }

                mongoFilterObject.weight.$lt = numericMaxWeight;
            }
        }

        if (requestedVampiresGreaterThan) {
            const numericMinVampires = Number(requestedVampiresGreaterThan);

            if (!Number.isNaN(numericMinVampires)) {
                mongoFilterObject.vampires = { $gt: numericMinVampires };
            }
        }

        if (requestedVaccinated === "true") {
            mongoFilterObject.vaccinated = true;
        } else if (requestedVaccinated === "false") {
            mongoFilterObject.vaccinated = false;
        }

        if (requestedVampiresExists === "true") {
            mongoFilterObject.vampires = { $gt: 0 };
        } else if (requestedVampiresExists === "false") {
            mongoFilterObject.vampires = 0;
        }

        if (requestedGender) {
            mongoFilterObject.gender = requestedGender;
        }

        const matchingUnicorns = await UnicornModel.find(mongoFilterObject);

        return response.status(200).json(matchingUnicorns);
    } catch (fetchError) {
        console.error("Error fetching unicorns:", fetchError);

        return response
            .status(500)
            .json({ error: "An error occurred while fetching unicorns." });
    }
});

expressApplication.get("/unicorns/:name", async (request, response) => {
    try {
        const unicornName = request.params.name;
        const foundUnicorn = await UnicornModel.findOne({ name: unicornName });

        if (!foundUnicorn) {
            return response
                .status(404)
                .json({ error: `Unicorn with name '${unicornName}' not found.` });
        }
        return response.status(200).json(foundUnicorn);
    } catch (lookupError) {
        console.error("Error fetching unicorn by name:", lookupError);

        return response
            .status(500)
            .json({ error: "An error occurred while retrieving the unicorn." });
    }
});
// ----------------------------------------------------------
// PUT /unicorns/:name
// ----------------------------------------------------------
expressApplication.put("/unicorns/:name", async (request, response) => {
    try {

        const unicornNameFromPath = request.params.name;


        const {
            dob,
            loves,
            weight,
            vampires,
            gender,
            vaccinated,
        } = request.body;

        const unicornToUpdate = await UnicornModel.findOne({
            name: unicornNameFromPath,
        });

        if (!unicornToUpdate) {
            return response
                .status(404)
                .json({
                    error: `Unicorn with name '${unicornNameFromPath}' was not found, so it cannot be updated.`,
                });
        }

        if (dob !== undefined) {
            unicornToUpdate.dob = dob;
        }

        if (loves !== undefined) {
            unicornToUpdate.loves = loves;
        }

        if (weight !== undefined) {
            unicornToUpdate.weight = weight;
        }

        if (vampires !== undefined) {
            unicornToUpdate.vampires = vampires;
        }

        if (gender !== undefined) {
            unicornToUpdate.gender = gender;
        }

        if (vaccinated !== undefined) {
            unicornToUpdate.vaccinated = vaccinated;
        }
        const updatedUnicorn = await unicornToUpdate.save();

        return response.status(200).json(updatedUnicorn);
    } catch (updateError) {

        console.error("Error updating unicorn:", updateError);

        return response
            .status(500)
            .json({
                error: "An error occurred while updating the unicorn.",
            });
    }
});
// ----------------------------------------------------------
// DELETE /unicorns/:name
// ----------------------------------------------------------
expressApplication.delete("/unicorns/:name", async (request, response) => {
    try {

        const unicornNameFromPath = request.params.name;

        const deletedUnicorn = await UnicornModel.findOneAndDelete({
            name: unicornNameFromPath,
        });
        if (!deletedUnicorn) {
            return response
                .status(404)
                .json({
                    error: `Unicorn with name '${unicornNameFromPath}' was not found, so it cannot be deleted.`,
                });
        }
        return response.status(200).json({
            message: `Unicorn '${unicornNameFromPath}' has been successfully deleted.`,
            deletedUnicorn: deletedUnicorn,
        });
    } catch (deleteError) {
        console.error("Error deleting unicorn:", deleteError);

        return response
            .status(500)
            .json({
                error: "An error occurred while deleting the unicorn.",
            });
    }
});


// -----------------------------------------------
// Start the server by making it listen on port 3000
// When the server is ready, the callback function runs
// and prints a message to the terminal.
// -----------------------------------------------
const PORT = process.env.PORT || 3000;

expressApplication.listen(PORT, () => {
    console.log(`Unicorn API server is running on port ${PORT}`);
});
