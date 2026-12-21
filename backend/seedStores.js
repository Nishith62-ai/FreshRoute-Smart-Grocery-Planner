
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const Store = require("./models/Store");

const importStores = async () => {
  try {
    await connectDB();

    // Read the original GeoJSON dataset
    const filePath = path.join(
      __dirname,
      "..",
      "data",
      "bengaluru_stores.geojson"
    );

    const geoData = JSON.parse(fs.readFileSync(filePath, "utf8"));

    const features = geoData.features || [];

    const stores = [];

    let skipped = 0;

    for (const feature of features) {
      const properties = feature.properties || {};
      const coordinates = feature.geometry?.coordinates;

      // Get OpenStreetMap ID
      const osmId =
        properties["@id"] ||
        properties.id ||
        feature.id;

      // Validate ID and coordinates
      if (
        !osmId ||
        !Array.isArray(coordinates) ||
        coordinates.length !== 2
      ) {
        skipped++;
        continue;
      }

      const [longitude, latitude] = coordinates;

      if (
        typeof longitude !== "number" ||
        typeof latitude !== "number" ||
        longitude < -180 ||
        longitude > 180 ||
        latitude < -90 ||
        latitude > 90
      ) {
        skipped++;
        continue;
      }

      // Convert OSM shop category
      const shopType = properties.shop;

      const categoryMap = {
        supermarket: "supermarket",
        convenience: "convenience",
        grocery: "grocery"
      };

      const category = categoryMap[shopType] || "other";

      // Build address from available OSM fields
      const address =
        properties["addr:full"] ||
        [
          properties["addr:housenumber"],
          properties["addr:street"],
          properties["addr:suburb"],
          properties["addr:city"]
        ]
          .filter(Boolean)
          .join(", ");

      stores.push({
        osmId: String(osmId),
        name: properties.name || null,
        brand: properties.brand || null,
        category,
        address,
        location: {
          type: "Point",
          coordinates: [longitude, latitude]
        },
        source: "OpenStreetMap"
      });
    }

    // Insert new stores or update existing stores by OSM ID
    if (stores.length > 0) {
      const operations = stores.map((store) => ({
        updateOne: {
          filter: { osmId: store.osmId },
          update: { $set: store },
          upsert: true
        }
      }));

      const result = await Store.bulkWrite(operations);

      console.log("Store import completed.");
      console.log("Valid records:", stores.length);
      console.log("Inserted:", result.upsertedCount);
      console.log("Updated:", result.modifiedCount);
      console.log("Skipped:", skipped);
    } else {
      console.log("No valid store records found.");
      console.log("Skipped:", skipped);
    }
  } catch (error) {
    console.error("Store import failed:", error.message);
  } finally {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
};

importStores();
