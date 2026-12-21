
const mongoose = require("mongoose");

const storeSchema = new mongoose.Schema(
  {
    osmId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    name: {
      type: String,
      default: null,
      trim: true
    },

    brand: {
      type: String,
      default: null,
      trim: true
    },

    category: {
      type: String,
      enum: ["supermarket", "convenience", "grocery", "other"],
      default: "other"
    },

    address: {
      type: String,
      default: "",
      trim: true
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
        required: true
      },

      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: function (coordinates) {
            return (
              coordinates.length === 2 &&
              coordinates[0] >= -180 &&
              coordinates[0] <= 180 &&
              coordinates[1] >= -90 &&
              coordinates[1] <= 90
            );
          },
          message: "Coordinates must be [longitude, latitude]."
        }
      }
    },

    source: {
      type: String,
      default: "OpenStreetMap"
    }
  },
  { timestamps: true }
);

storeSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Store", storeSchema);
