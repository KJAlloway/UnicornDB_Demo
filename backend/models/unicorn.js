// Import Mongoose library
// ----------------------------------------------
const mongoose = require("mongoose");
const { type } = require("os");

// ----------------------------------------------------------
// Define the schema for a Unicorn document.
//
// A "schema" is like a blueprint for how each unicorn
// will be stored in the database. It defines the fields,
// their types, and some optional rules.
//
//  - name: unicorn name
//  - dob: date of birth
//  - loves: array of things the unicorn loves
//  - weight: number (their weight)
//  - vampires: number of vampire encounters
//  - gender: string describing the gender
//  - vaccinated: boolean (true / false)
// ----------------------------------------------------------
const unicornSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },

    dob: {
        type: Date,
        required: false,
    },

    loves: {
        type: [String],
        default: [],
    },

    weight: {
        type: Number,
        required: false,
    },

    vampires: {
        type: Number,
        required: false,
        default: 0,
    },

    gender: {
        type: String,
        required: false,
    },

    vaccinated: {
        type: Boolean,
        required: false,
        default: false,
    },
});
// ----------------------------------------------------------
// Create a Mongoose model from the schema.
//
// "Unicorn" is the name of the model. Mongoose will
// automatically look for a MongoDB collection named
// "unicorns" (lowercase, plural) to store these documents.
//
// We export this model so other files (like server.js) can
// import it and use it to interact with the database.
// ----------------------------------------------------------
const UnicornModel = mongoose.model("Unicorn", unicornSchema);

module.exports = UnicornModel;