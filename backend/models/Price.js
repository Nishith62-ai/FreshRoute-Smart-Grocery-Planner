const mongoose = require("mongoose");

const priceSchema = new mongoose.Schema(
  {
    storeId: {
      type: mongoose.Schema.ObjectId,
      ref: "Store",
      required: [true, "Store reference is required"],
      index: true
    },

    productId: {
      type: mongoose.Schema.ObjectId,
      ref: "Product",
      required: [true, "Product reference is required"],
      index: true
    },

    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price must be a positive number"]
    },

    availability: {
      type: Boolean,
      default: true,
      required: true
    },

    source: {
      type: String,
      trim: true,
      default: "sample",
      enum: ["sample", "verified"]
    },

    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

priceSchema.index({ storeId: 1, productId: 1 }, { unique: true });

module.exports = mongoose.model("Price", priceSchema);
