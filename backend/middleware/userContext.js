// Shopping lists are scoped by an anonymous client id (no login system in this app).
// The frontend generates one id per browser and sends it as the x-user-id header.
const USER_ID_PATTERN = /^[A-Za-z0-9._-]{3,64}$/;

module.exports = (req, res, next) => {
  const raw = req.get("x-user-id") || req.query.userId || (req.body && req.body.userId) || "demo-user";

  if (typeof raw !== "string" || !USER_ID_PATTERN.test(raw)) {
    return res.status(400).json({
      success: false,
      message: "Invalid user id. Use 3-64 letters, digits, dot, underscore or dash."
    });
  }

  req.userId = raw;
  next();
};
