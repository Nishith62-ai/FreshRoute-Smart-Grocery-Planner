const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true
    },

    brand: {
      type: String,
      trim: true,
      default: null
    },

    category: {
      type: String,
      trim: true,
      default: "grocery"
    },

    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"]
    },

    unit: {
      type: String,
      trim: true,
      required: [true, "Unit is required"],
      enum: ["kg", "g", "piece", "liter", "litre", "ml", "dozen", "pack"]
    },

    description: {
      type: String,
      trim: true,
      default: ""
    },

    image: {
      type: String,
      trim: true,
      default: null
    },

    source: {
      type: String,
      trim: true,
      default: "sample",
      enum: ["sample", "verified"]
    }
  },
  { timestamps: true }
);

productSchema.index({ name: 1, brand: 1 }, { unique: true });

module.exports = mongoose.model("Product", productSchema);
