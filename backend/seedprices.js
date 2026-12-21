
require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");
const Store = require("./models/Store");
const Price = require("./models/Price");

const pricesByProduct = {
  Rice: [55, 70],
  Milk: [40, 25],
  Sugar: [60, 45],
  "Wheat Flour": [45, 65],
  "Cooking Oil": [150, 125]
};

const storeIds = [
  "6b281a57c110c8e03276b2b4",
  "6b281a57c110c8e03276b299"
];

async function seedPrices() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const stores = await Store.find({
      _id: { $in: storeIds }
    });

    if (stores.length !== 2) {
      throw new Error("Both stores must exist.");
    }

    const products = await Product.find();
    let count = 0;

    for (const product of products) {
      const values = pricesByProduct[product.name];

      if (!values) continue;

      for (let i = 0; i < storeIds.length; i++) {
        await Price.updateOne(
          {
            storeId: storeIds[i],
            productId: product._id
          },
          {
            $set: {
              price: values[i],
              availability: true,
              source: "sample",
              updatedAt: new Date()
            }
          },
          { upsert: true }
        );

        count++;
      }
    }

    console.log(`Updated ${count} sample price records.`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedPrices();
