const ShoppingList = require("../models/ShoppingList");
const Product = require("../models/Product");
const Price = require("../models/Price");
const { isValidId, parsePaging, sendError } = require("../utils/http");

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Recompute the estimated total from the stored per-item prices.
 * Only items that have a price record contribute; the rest are reported as unpriced,
 * so a total is never invented.
 */
const recalc = (list) => {
  let total = 0;
  list.items.forEach((item) => {
    if (typeof item.priceAtTimeOfAddition === "number") {
      total += item.priceAtTimeOfAddition * item.quantity;
    }
  });
  list.totalEstimatedCost = round2(total);
};

const POPULATE = [
  { path: "items.productId", select: "name brand category quantity unit source" },
  { path: "items.storeId", select: "name brand category" }
];

const present = (list) => {
  const obj = typeof list.toObject === "function" ? list.toObject() : list;
  const items = obj.items || [];
  const priced = items.filter((i) => typeof i.priceAtTimeOfAddition === "number");

  return {
    ...obj,
    summary: {
      itemCount: items.length,
      pricedItems: priced.length,
      unpricedItems: items.length - priced.length,
      containsSamplePrices: priced.some((i) => i.priceSource !== "verified"),
      totalEstimatedCost: obj.totalEstimatedCost || 0
    }
  };
};

const findOwned = (req) => ShoppingList.findOne({ _id: req.params.id, userId: req.userId });

const invalidId = (res) => res.status(400).json({ success: false, message: "Invalid shopping list ID" });
const notFound = (res) => res.status(404).json({ success: false, message: "Shopping list not found" });

// GET /api/shopping-lists
const getShoppingLists = async (req, res) => {
  try {
    const { page, limit, skip } = parsePaging(req.query, { defaultLimit: 20, maxLimit: 100 });
    const filter = { userId: req.userId };

    const [lists, total] = await Promise.all([
      ShoppingList.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(POPULATE),
      ShoppingList.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      count: lists.length,
      total,
      currentPage: page,
      lists: lists.map(present)
    });
  } catch (error) {
    sendError(res, error);
  }
};

// GET /api/shopping-lists/:id
const getShoppingListById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return invalidId(res);
    const list = await findOwned(req).populate(POPULATE);
    if (!list) return notFound(res);
    res.status(200).json({ success: true, list: present(list) });
  } catch (error) {
    sendError(res, error);
  }
};

// POST /api/shopping-lists   { listName }
const createShoppingList = async (req, res) => {
  try {
    const listName = String(req.body.listName || "").trim() || "Shopping List";

    const list = await ShoppingList.create({
      userId: req.userId,
      listName,
      items: [],
      totalEstimatedCost: 0,
      status: "active"
    });

    res.status(201).json({ success: true, list: present(list) });
  } catch (error) {
    sendError(res, error);
  }
};

// PUT /api/shopping-lists/:id   { listName?, status? }   (items are managed via /items)
const updateShoppingList = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return invalidId(res);

    const list = await findOwned(req);
    if (!list) return notFound(res);

    if (req.body.listName !== undefined) {
      const name = String(req.body.listName).trim();
      if (!name) return res.status(400).json({ success: false, message: "List name cannot be empty" });
      list.listName = name;
    }

    if (req.body.status !== undefined) {
      if (!["active", "completed", "archived"].includes(req.body.status)) {
        return res.status(400).json({ success: false, message: "status must be active, completed or archived" });
      }
      list.status = req.body.status;
    }

    await list.save();
    await list.populate(POPULATE);
    res.status(200).json({ success: true, list: present(list) });
  } catch (error) {
    sendError(res, error);
  }
};

// DELETE /api/shopping-lists/:id
const deleteShoppingList = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return invalidId(res);

    const result = await ShoppingList.deleteOne({ _id: req.params.id, userId: req.userId });
    if (!result.deletedCount) return notFound(res);

    res.status(200).json({ success: true, message: "Shopping list deleted" });
  } catch (error) {
    sendError(res, error);
  }
};

// POST /api/shopping-lists/:id/items   { productId, quantity?, storeId? }
// With storeId: uses that store's price record. Without: uses the lowest available price record.
const addItem = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return invalidId(res);

    const { productId, storeId } = req.body;
    const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);

    if (!isValidId(productId)) {
      return res.status(400).json({ success: false, message: "A valid productId is required" });
    }
    if (storeId !== undefined && storeId !== null && storeId !== "" && !isValidId(storeId)) {
      return res.status(400).json({ success: false, message: "Invalid storeId" });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ success: false, message: "Quantity must be a whole number from 1 to 99" });
    }

    const list = await findOwned(req);
    if (!list) return notFound(res);

    const product = await Product.findById(productId).lean();
    if (!product) return res.status(404).json({ success: false, message: "Product not found" });

    const priceFilter = { productId, availability: true };
    if (storeId) priceFilter.storeId = storeId;

    const priceRecord = await Price.findOne(priceFilter).sort({ price: 1 }).lean();

    if (storeId && !priceRecord) {
      return res.status(404).json({
        success: false,
        message: "No available price record for this product at the selected store"
      });
    }

    const resolvedStoreId = priceRecord ? priceRecord.storeId : null;

    const existing = list.items.find(
      (i) =>
        String(i.productId) === String(productId) &&
        String(i.storeId || "") === String(resolvedStoreId || "")
    );

    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + quantity);
      if (priceRecord) {
        existing.priceAtTimeOfAddition = priceRecord.price;
        existing.priceSource = priceRecord.source;
      }
    } else {
      list.items.push({
        productId,
        storeId: resolvedStoreId,
        quantity,
        priceAtTimeOfAddition: priceRecord ? priceRecord.price : null,
        priceSource: priceRecord ? priceRecord.source : null
      });
    }

    recalc(list);
    await list.save();
    await list.populate(POPULATE);

    res.status(201).json({ success: true, list: present(list) });
  } catch (error) {
    sendError(res, error);
  }
};

// PUT /api/shopping-lists/:id/items/:itemId   { quantity }
const updateItem = async (req, res) => {
  try {
    if (!isValidId(req.params.id) || !isValidId(req.params.itemId)) return invalidId(res);

    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return res.status(400).json({ success: false, message: "Quantity must be a whole number from 1 to 99" });
    }

    const list = await findOwned(req);
    if (!list) return notFound(res);

    const item = list.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: "Item not found in this list" });

    item.quantity = quantity;
    recalc(list);
    await list.save();
    await list.populate(POPULATE);

    res.status(200).json({ success: true, list: present(list) });
  } catch (error) {
    sendError(res, error);
  }
};

// DELETE /api/shopping-lists/:id/items/:itemId
const removeItem = async (req, res) => {
  try {
    if (!isValidId(req.params.id) || !isValidId(req.params.itemId)) return invalidId(res);

    const list = await findOwned(req);
    if (!list) return notFound(res);

    const item = list.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: "Item not found in this list" });

    item.deleteOne();
    recalc(list);
    await list.save();
    await list.populate(POPULATE);

    res.status(200).json({ success: true, list: present(list) });
  } catch (error) {
    sendError(res, error);
  }
};

module.exports = {
  getShoppingLists,
  getShoppingListById,
  createShoppingList,
  updateShoppingList,
  deleteShoppingList,
  addItem,
  updateItem,
  removeItem,
  recalc
};
