const Product = require("../models/Product");
const { isValidId, escapeRegex, parsePaging, sendError } = require("../utils/http");

/**
 * GET /api/products
 * List products with search, category filter and pagination
 */
const getProducts = async (req, res) => {
  try {
    const { search, category } = req.query;
    const { page, limit, skip } = parsePaging(req.query, { defaultLimit: 20, maxLimit: 500 });

    const filter = {};

    if (search) {
      const rx = new RegExp(escapeRegex(String(search).slice(0, 80)), "i");
      filter.$or = [{ name: rx }, { brand: rx }];
    }

    if (category) {
      filter.category = String(category);
    }

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ name: 1, _id: 1 }).skip(skip).limit(limit),
      Product.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      products
    });
  } catch (error) {
    sendError(res, error);
  }
};

/**
 * GET /api/products/:id
 * Get single product
 */
const getProductById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.status(200).json({ success: true, product });
  } catch (error) {
    sendError(res, error);
  }
};

/**
 * POST /api/products
 * Create a new product
 */
const createProduct = async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json({ success: true, product });
  } catch (error) {
    sendError(res, error);
  }
};

/**
 * PUT /api/products/:id
 * Update a product
 */
const updateProduct = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.status(200).json({ success: true, product });
  } catch (error) {
    sendError(res, error);
  }
};

/**
 * DELETE /api/products/:id
 * Delete a product
 */
const deleteProduct = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.status(200).json({ success: true, message: "Product deleted" });
  } catch (error) {
    sendError(res, error);
  }
};

/**
 * GET /api/products/categories
 * List distinct categories
 */
const getCategories = async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    res.status(200).json({ success: true, categories });
  } catch (error) {
    sendError(res, error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories
};
