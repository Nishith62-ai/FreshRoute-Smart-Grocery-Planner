require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const products = [
  { name: "Rice", brand: "Demo Brand", category: "Grains", quantity: 1, unit: "kg", source: "sample" },
  { name: "Milk", brand: "Demo Brand", category: "Dairy", quantity: 1, unit: "litre", source: "sample" },
  { name: "Sugar", brand: "Demo Brand", category: "Essentials", quantity: 1, unit: "kg", source: "sample" },
  { name: "Wheat Flour", brand: "Demo Brand", category: "Grains", quantity: 1, unit: "kg", source: "sample" },
  { name: "Cooking Oil", brand: "Demo Brand", category: "Essentials", quantity: 1, unit: "litre", source: "sample" }
];

async function seedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    for (const product of products) {
      await Product.updateOne(
        { name: product.name, brand: product.brand },
        { $set: product },
        { upsert: true }
      );
    }

    console.log("Sample products inserted successfully.");
  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();