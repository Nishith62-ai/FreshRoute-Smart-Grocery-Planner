
require("dotenv").config();

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Store = require("./models/Store");

async function seedNamedStores() {
  try {
    const filePath = path.join(
      __dirname,
      "../data/bengaluru_named_stores.geojson"
    );

    const geojson = JSON.parse(fs.readFileSync(filePath, "utf8"));

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const operations = [];

    for (const feature of geojson.features) {
      const properties = feature.properties || {};
      const coordinates = feature.geometry?.coordinates;

      const osmId = feature.id || properties["@id"];
      const name = properties.name;

      if (
        !osmId ||
        !name ||
        feature.geometry?.type !== "Point" ||
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        !coordinates.every(Number.isFinite)
      ) {
        continue;
      }

      const shop = properties.shop;

      const category = [
        "supermarket",
        "convenience",
        "grocery"
      ].includes(shop) ? shop : "other";

      const addressParts = [
        properties["addr:housenumber"],
        properties["addr:street"],
        properties["addr:suburb"],
        properties["addr:city"]
      ].filter(Boolean);

      operations.push({
        updateOne: {
          filter: { osmId },
          update: {
            $set: {
              name,
              brand: properties.brand || null,
              category,
              address: addressParts.join(", "),
              location: {
                type: "Point",
                coordinates
              },
              source: "OpenStreetMap"
            },
            $setOnInsert: { osmId }
          },
          upsert: true
        }
      });
    }

    console.log("Valid named records:", operations.length);

    let result = {
      matchedCount: 0,
      modifiedCount: 0,
      upsertedCount: 0
    };

    if (operations.length > 0) {
      result = await Store.bulkWrite(operations, {
        ordered: false
      });
    }

    console.log("Import completed");
    console.log("Matched:", result.matchedCount);
    console.log("Updated:", result.modifiedCount);
    console.log("Inserted:", result.upsertedCount);

  } catch (error) {
    console.error("Import failed:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
}

seedNamedStores();
