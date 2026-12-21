const mongoose = require("mongoose");

const shoppingListSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, "User ID is required"],
      trim: true
    },

    listName: {
      type: String,
      trim: true,
      default: "Shopping List",
      maxlength: [80, "List name must be 80 characters or fewer"]
    },

    items: [
      {
        productId: {
          type: mongoose.Schema.ObjectId,
          ref: "Product",
          required: [true, "Product reference is required"]
        },

        storeId: {
          type: mongoose.Schema.ObjectId,
          ref: "Store",
          default: null
        },

        quantity: {
          type: Number,
          required: [true, "Quantity is required"],
          min: [1, "Quantity must be at least 1"]
        },

        priceAtTimeOfAddition: {
          type: Number,
          default: null,
          min: [0, "Price must be a positive number"]
        },

        // "sample" | "verified" | null (copied from the price record used)
        priceSource: {
          type: String,
          default: null
        }
      }
    ],

    totalEstimatedCost: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      trim: true,
      default: "active",
      enum: ["active", "completed", "archived"]
    }
  },
  { timestamps: true }
);

shoppingListSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("ShoppingList", shoppingListSchema);
