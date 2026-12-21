const Store = require("../models/Store");
const { isValidId, escapeRegex, parsePaging, sendError } = require("../utils/http");

const CATEGORIES = ["supermarket", "convenience", "grocery", "other"];

/**
 * GET /api/stores
 * Query: page, limit (max 2000), search, category, named=true, minLat,maxLat,minLng,maxLng
 * Named stores are listed first. Stores without a name are returned with name = null
 * (names are never invented).
 */
const getStores = async (req, res) => {
  try {
    const { search, category, named, minLat, maxLat, minLng, maxLng } = req.query;
    const { page, limit, skip } = parsePaging(req.query, { defaultLimit: 20, maxLimit: 2000 });

    const filter = {};
    const and = [];

    if (search) {
      const rx = new RegExp(escapeRegex(String(search).slice(0, 80)), "i");
      and.push({ $or: [{ name: rx }, { brand: rx }, { address: rx }] });
    }

    if (category) {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ success: false, message: `category must be one of: ${CATEGORIES.join(", ")}` });
      }
      filter.category = category;
    }

    if (named === "true") {
      and.push({ name: { $nin: [null, ""] } });
    }

    // Bounding box for map views. GeoJSON order is [longitude, latitude].
    const range = (min, max) => {
      const r = {};
      if (min !== undefined && Number.isFinite(parseFloat(min))) r.$gte = parseFloat(min);
      if (max !== undefined && Number.isFinite(parseFloat(max))) r.$lte = parseFloat(max);
      return Object.keys(r).length ? r : null;
    };
    const lngRange = range(minLng, maxLng);
    const latRange = range(minLat, maxLat);
    if (lngRange) filter["location.coordinates.0"] = lngRange;
    if (latRange) filter["location.coordinates.1"] = latRange;

    if (and.length) filter.$and = and;

    const [stores, total] = await Promise.all([
      Store.aggregate([
        { $match: filter },
        {
          $addFields: {
            hasName: { $cond: [{ $and: [{ $ne: ["$name", null] }, { $ne: ["$name", ""] }] }, 1, 0] }
          }
        },
        { $sort: { hasName: -1, name: 1, _id: 1 } },
        { $skip: skip },
        { $limit: limit },
        { $project: { hasName: 0 } }
      ]),
      Store.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      count: stores.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      stores
    });
  } catch (error) {
    sendError(res, error);
  }
};

// GET /api/stores/:id
const getStoreById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID" });
    }
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ success: false, message: "Store not found" });
    res.status(200).json({ success: true, store });
  } catch (error) {
    sendError(res, error);
  }
};

/**
 * GET /api/stores/nearby?lng=&lat=&radius=km
 * Uses the 2dsphere index. Distances are geodesic straight-line, not road distance.
 */
const getNearbyStores = async (req, res) => {
  try {
    const { lng, lat, radius = 5 } = req.query;

    if (lng === undefined || lat === undefined) {
      return res.status(400).json({ success: false, message: "lng and lat query parameters are required" });
    }

    const longitude = parseFloat(lng);
    const latitude = parseFloat(lat);
    const radiusKm = parseFloat(radius);

    if (
      !Number.isFinite(longitude) || !Number.isFinite(latitude) || !Number.isFinite(radiusKm) ||
      longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90 || radiusKm <= 0 || radiusKm > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid lng/lat, or radius must be between 0 and 100 km"
      });
    }

    const stores = await Store.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [longitude, latitude] },
          $maxDistance: radiusKm * 1000
        }
      }
    }).limit(100);

    res.status(200).json({ success: true, count: stores.length, stores });
  } catch (error) {
    sendError(res, error);
  }
};

// GET /api/stores/categories
const getCategories = async (req, res) => {
  try {
    const categories = await Store.distinct("category");
    res.status(200).json({ success: true, categories });
  } catch (error) {
    sendError(res, error);
  }
};

module.exports = { getStores, getStoreById, getNearbyStores, getCategories };
