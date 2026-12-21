
const Price = require("../models/Price");
const Product = require("../models/Product");

const { isValidId } = require("../utils/http");

// GET /api/prices
const getPrices = async (req, res) => {
  try {
    const { page = 1, limit = 20, productId, storeId } = req.query;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

    const filter = {};

    if (productId) {
      if (!isValidId(productId)) {
        return res.status(400).json({ success: false, message: "Invalid product ID" });
      }
      filter.productId = productId;
    }

    if (storeId) {
      if (!isValidId(storeId)) {
        return res.status(400).json({ success: false, message: "Invalid store ID" });
      }
      filter.storeId = storeId;
    }

    const [prices, total] = await Promise.all([
      Price.find(filter)
        .populate("productId", "name brand category quantity unit")
        .populate("storeId", "name brand category")
        .sort({ updatedAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),
      Price.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      count: prices.length,
      total,
      totalPages: Math.ceil(total / pageSize),
      currentPage,
      prices
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/prices/:id
const getPriceById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid price ID" });
    }

    const price = await Price.findById(req.params.id)
      .populate("productId", "name brand")
      .populate("storeId", "name brand");

    if (!price) {
      return res.status(404).json({ success: false, message: "Price not found" });
    }

    res.status(200).json({ success: true, price });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/prices
const createPrice = async (req, res) => {
  try {
    const { productId, storeId, price } = req.body;

    if (!isValidId(productId) || !isValidId(storeId)) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and storeId are required"
      });
    }

    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a non-negative number"
      });
    }

    const savedPrice = await Price.create(req.body);
    res.status(201).json({ success: true, price: savedPrice });
  } catch (error) {
    res.status(error.name === "ValidationError" ? 400 : 500)
      .json({ success: false, message: error.message });
  }
};

// PUT /api/prices/:id
const updatePrice = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid price ID" });
    }

    const price = await Price.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!price) {
      return res.status(404).json({ success: false, message: "Price not found" });
    }

    res.status(200).json({ success: true, price });
  } catch (error) {
    res.status(error.name === "ValidationError" ? 400 : 500)
      .json({ success: false, message: error.message });
  }
};

// DELETE /api/prices/:id
const deletePrice = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid price ID" });
    }

    const price = await Price.findByIdAndDelete(req.params.id);

    if (!price) {
      return res.status(404).json({ success: false, message: "Price not found" });
    }

    res.status(200).json({ success: true, message: "Price deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/prices/compare/:productId
const comparePrices = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isValidId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const prices = await Price.find({ productId })
      .populate("storeId", "name brand category")
      .sort({ price: 1 });

    res.status(200).json({
      success: true,
      result: {
        productId: product._id,
        productName: product.name,
        brand: product.brand,
        totalStores: prices.length,
        lowestPrice: prices.length ? prices[0].price : null,
        prices
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getPrices,
  getPriceById,
  createPrice,
  updatePrice,
  deletePrice,
  comparePrices
};
