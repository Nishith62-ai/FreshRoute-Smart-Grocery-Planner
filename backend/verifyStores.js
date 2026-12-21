require("dotenv").config();

const mongoose = require("mongoose");
const Store = require("./models/Store");

async function verifyStores() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Total stores:", await Store.countDocuments());

    console.log(
      "Named stores:",
      await Store.countDocuments({
        name: { $ne: null, $exists: true }
      })
    );

    const samples = await Store.find({
      name: { $ne: null, $exists: true }
    }).limit(5).select("name brand category osmId");

    console.log("Sample named stores:", samples);
  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

verifyStores();