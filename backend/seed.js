const mongoose = require("mongoose");
const UnicornModel = require("./models/unicorn");

const mongoDbConnectionString = "mongodb://127.0.0.1:27017/unicorns_api";

async function seed() {
    try {
        await mongoose.connect(mongoDbConnectionString);
        console.log("Connected to MongoDB.");

        await UnicornModel.deleteMany({});
        console.log("Cleared unicorn collection.");

        const unicorns = [
            {
                name: "Roooooodles",
                dob: "2012-05-01",
                loves: ["rainbows", "apple", "carrot"],
                weight: 120,
                vampires: 3,
                gender: "f",
                vaccinated: true,
            },
            {
                name: "Sparklehoof",
                dob: "2018-11-20",
                loves: ["sugar", "cloudberries"],
                weight: 95,
                vampires: 0,
                gender: "m",
                vaccinated: false,
            },
            {
                name: "Moonshadow",
                dob: "2015-03-14",
                loves: ["stardust", "dreams"],
                weight: 140,
                vampires: 7,
                gender: "f",
                vaccinated: true,
            },
            {
                name: "Bramblebeard",
                dob: "2010-07-08",
                loves: ["moss", "berries"],
                weight: 160,
                vampires: 12,
                gender: "m",
                vaccinated: true,
            },
            {
                name: "Twinkletoes",
                dob: "2020-09-30",
                loves: ["sugar", "carrot"],
                weight: 60,
                vampires: 0,
                gender: "nb",
                vaccinated: false,
            },
            {
                name: "Nebula",
                dob: "2013-01-22",
                loves: ["stardust", "apple"],
                weight: 110,
                vampires: 4,
                gender: "f",
                vaccinated: true,
            },
            {
                name: "Stormmane",
                dob: "2016-04-18",
                loves: ["thunder", "rainbows"],
                weight: 145,
                vampires: 9,
                gender: "m",
                vaccinated: false,
            },
            {
                name: "Merryhoof",
                dob: "2019-12-10",
                loves: ["carrot", "sugar"],
                weight: 80,
                vampires: 0,
                gender: "f",
                vaccinated: true,
            },
            {
                name: "Eclipsia",
                dob: "2014-06-05",
                loves: ["dreams", "moonlight"],
                weight: 135,
                vampires: 15,
                gender: "f",
                vaccinated: true,
            },
            {
                name: "Glittergut",
                dob: "2011-02-28",
                loves: ["rainbows", "berries"],
                weight: 152,
                vampires: 2,
                gender: "m",
                vaccinated: false,
            },
            {
                name: "Dustmane",
                dob: "2017-08-12",
                loves: ["grass", "apple"],
                weight: 105,
                vampires: 1,
                gender: "m",
                vaccinated: true,
            },
        ];

        await UnicornModel.insertMany(unicorns);

        console.log("Inserted unicorn seed data.");
        process.exit();
    } catch (err) {
        console.error("Seed error:", err);
        process.exit(1);
    }
}

seed();
