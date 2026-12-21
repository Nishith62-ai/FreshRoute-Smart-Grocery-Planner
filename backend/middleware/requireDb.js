const { isDbReady, getDbStatus } = require("../config/db");

// Return a clear 503 instead of hanging/500ing when MongoDB is unreachable.
module.exports = (req, res, next) => {
  if (isDbReady()) return next();

  const status = getDbStatus();
  res.status(503).json({
    success: false,
    message: "Database is not available right now.",
    detail: status.error,
    hint: status.hint
  });
};
