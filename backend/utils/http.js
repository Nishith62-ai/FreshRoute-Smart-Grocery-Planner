const mongoose = require("mongoose");

const isValidId = (id) => typeof id === "string" && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parsePaging = (query, { defaultLimit = 20, maxLimit = 100 } = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const sendError = (res, error, fallbackStatus = 500) => {
  if (error?.name === "ValidationError" || error?.name === "CastError") {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ success: false, message: "A record with these values already exists." });
  }
  return res.status(fallbackStatus).json({ success: false, message: error?.message || "Internal server error" });
};

module.exports = { isValidId, escapeRegex, parsePaging, sendError };
