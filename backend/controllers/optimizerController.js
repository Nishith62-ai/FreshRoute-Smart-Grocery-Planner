const Product = require("../models/Product");
const Price = require("../models/Price");
const Store = require("../models/Store");
const { isValidId, sendError } = require("../utils/http");
const { computeOptions } = require("../utils/optimizerCore");

const DEFAULT_TRAVEL_COST_PER_KM = 10;

/**
 * POST /api/optimizer
 * Body: {
 *   productIds: string[]            (1-20 unique ids, required)
 *   quantities?: { [productId]: int }
 *   stores?: string[]               (restrict to these store ids)
 *   origin?: { lat, lng }           (optional start/end point for the trip)
 *   travelCostPerKm?: number        (default 10, in INR per straight-line km - an assumption)
 * }
 */
const optimizeShopping = async (req, res) => {
  try {
    const { productIds, stores: requestedStores = [], quantities = {}, origin } = req.body || {};

    if (!Array.isArray(productIds) || productIds.length === 0 || productIds.length > 20) {
      return res.status(400).json({ success: false, message: "Provide between 1 and 20 product IDs." });
    }
    if (productIds.some((id) => !isValidId(id)) || new Set(productIds).size !== productIds.length) {
      return res.status(400).json({ success: false, message: "Product IDs must be unique, valid IDs." });
    }
    if (!Array.isArray(requestedStores) || requestedStores.some((id) => !isValidId(id))) {
      return res.status(400).json({ success: false, message: "stores must be an array of valid store IDs." });
    }

    const qty = {};
    for (const id of productIds) {
      const q = quantities && quantities[id] !== undefined ? Number(quantities[id]) : 1;
      if (!Number.isInteger(q) || q < 1 || q > 99) {
        return res.status(400).json({ success: false, message: "Quantities must be whole numbers from 1 to 99." });
      }
      qty[id] = q;
    }

    let perKm = DEFAULT_TRAVEL_COST_PER_KM;
    if (req.body.travelCostPerKm !== undefined) {
      perKm = Number(req.body.travelCostPerKm);
      if (!Number.isFinite(perKm) || perKm < 0 || perKm > 1000) {
        return res.status(400).json({ success: false, message: "travelCostPerKm must be between 0 and 1000." });
      }
    }

    let originPoint = null;
    if (origin !== undefined && origin !== null) {
      const lat = Number(origin.lat);
      const lon = Number(origin.lng ?? origin.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        return res.status(400).json({ success: false, message: "origin must have valid lat and lng." });
      }
      originPoint = { lat, lon };
    }

    const products = await Product.find({ _id: { $in: productIds } }).lean();
    if (products.length !== productIds.length) {
      return res.status(400).json({ success: false, message: "One or more products were not found." });
    }
    // keep the caller's order
    const ordered = productIds.map((id) => products.find((p) => String(p._id) === id));

    const priceFilter = { productId: { $in: productIds }, availability: true };
    if (requestedStores.length > 0) priceFilter.storeId = { $in: requestedStores };

    const prices = await Price.find(priceFilter).lean();

    const methodology = {
      travelCostPerKm: perKm,
      currency: "INR",
      distanceMethod: "Haversine (great-circle) straight-line distance",
      distanceDisclaimer:
        "Haversine distance is the straight-line distance between two points on the Earth's surface. It is NOT road distance: real driving or riding distance is usually longer.",
      travelCostNote:
        "Travel cost = shortest straight-line round trip through the chosen stores x the assumed rate per km. The rate is a configurable assumption, not a real fuel/fare estimate.",
      steps: [
        "Take the latest available price record for each product at each store.",
        "Single-store option: a store only qualifies if it has every selected product.",
        "Multi-store option: for each pair/triple of stores, buy each product where it is cheapest among those stores.",
        "Add the estimated travel cost (round trip, straight-line) when more than one store is visited, or when a start point is given.",
        "Savings = best single-store total cost minus best overall total cost."
      ],
      priceNote:
        "Prices come from the database and are labelled sample or verified. Sample prices are demo data, not live market prices.",
      limits: "At most 3 stores per trip and 12 candidate stores are considered."
    };

    if (prices.length === 0) {
      return res.status(200).json({
        success: true,
        productsRequested: products.length,
        singleStoreOption: null,
        multiStoreOptions: [],
        bestOption: null,
        savingsComparedWithSingleStore: null,
        unavailableProducts: ordered.map((p) => ({ productId: String(p._id), name: p.name })),
        message: "No available price records exist for the selected products.",
        methodology
      });
    }

    const storeIds = [...new Set(prices.map((p) => String(p.storeId)))];
    const stores = await Store.find({ _id: { $in: storeIds } }).lean();

    const result = computeOptions({
      products: ordered,
      prices,
      stores,
      quantities: qty,
      origin: originPoint,
      perKm
    });

    let message = null;
    if (result.unavailableProducts.length > 0) {
      message =
        "Some selected products have no available price record, so no store (or combination of stores) can supply the full list: " +
        result.unavailableProducts.map((p) => p.name).join(", ") +
        ".";
    } else if (!result.bestOption) {
      message = "No store, or combination of up to 3 stores, has price records for every selected product.";
    }

    return res.status(200).json({
      success: true,
      productsRequested: products.length,
      ...result,
      message,
      methodology
    });
  } catch (error) {
    console.error("Optimizer error:", error);
    sendError(res, error);
  }
};

module.exports = { optimizeShopping };
