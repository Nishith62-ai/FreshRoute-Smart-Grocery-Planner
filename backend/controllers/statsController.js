const Store = require("../models/Store");
const Product = require("../models/Product");
const Price = require("../models/Price");
const ShoppingList = require("../models/ShoppingList");
const { sendError } = require("../utils/http");

// GET /api/stats  - real counts straight from MongoDB (used by the dashboard)
const getStats = async (req, res) => {
  try {
    const [stores, namedStores, products, prices, samplePrices, categories] = await Promise.all([
      Store.countDocuments(),
      Store.countDocuments({ name: { $nin: [null, ""] } }),
      Product.countDocuments(),
      Price.countDocuments(),
      Price.countDocuments({ source: "sample" }),
      Store.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }])
    ]);

    const shoppingLists = await ShoppingList.countDocuments({ userId: req.userId });

    res.status(200).json({
      success: true,
      stats: {
        stores,
        namedStores,
        unnamedStores: stores - namedStores,
        products,
        prices,
        samplePrices,
        shoppingLists,
        storeCategories: categories.map((c) => ({ category: c._id, count: c.count }))
      }
    });
  } catch (error) {
    sendError(res, error);
  }
};

module.exports = { getStats };
