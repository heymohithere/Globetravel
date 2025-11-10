const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require('../models/Listing.js');

main()
  .then(() => {
    console.log("connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect('mongodb://127.0.0.1:27017/Globetravel');
}

const initDB = async () => {
  await Listing.deleteMany({});
  // add owner to each seed object (use ObjectId for safety)
  const ownerId = new mongoose.Types.ObjectId("69039bf3ae16e72dd5f5da6d");
  const seeded = initData.data.map((obj) => ({ ...obj, owner: ownerId }));
  await Listing.insertMany(seeded);
  console.log("data was initialized with owner set");
};

// Ensure we initialize after the DB connection is established
main()
  .then(() => initDB())
  .catch((err) => console.log(err));