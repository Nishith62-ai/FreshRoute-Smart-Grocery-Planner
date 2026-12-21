require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { connectDB, getDbStatus } = require("./config/db");
const requireDb = require("./middleware/requireDb");
const userContext = require("./middleware/userContext");

const storeRoutes = require("./routes/storeRoutes");
const productRoutes = require("./routes/productRoutes");
const shoppingListRoutes = require("./routes/shoppingListRoutes");
const priceRoutes = require("./routes/priceRoutes");
const optimizerRoutes = require("./routes/optimizerRoutes");
const statsRoutes = require("./routes/statsRoutes");

const app = express();

// CORS: only the configured frontend origins (comma separated) are allowed.
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, PowerShell, health checks) that send no Origin header.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    allowedHeaders: ["Content-Type", "x-user-id"]
  })
);
app.use(express.json({ limit: "100kb" }));

// Health check (no database needed; reports database state honestly)
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "FreshRoute API is running", status: "healthy" });
});

app.get("/api/health", (req, res) => {
  const db = getDbStatus();
  res.status(db.connected ? 200 : 503).json({
    success: db.connected,
    api: "running",
    database: db,
    time: new Date().toISOString()
  });
});

// Everything below needs MongoDB.
app.use("/api/stores", requireDb, storeRoutes);
app.use("/api/products", requireDb, productRoutes);
app.use("/api/prices", requireDb, priceRoutes);
app.use("/api/optimizer", requireDb, optimizerRoutes);
app.use("/api/stats", requireDb, userContext, statsRoutes);
app.use("/api/shopping-lists", requireDb, userContext, shoppingListRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler (Express 5 forwards async errors here too)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body is not valid JSON" });
  }
  console.error("API Error:", err);
  res.status(err.status || 500).json({ success: false, message: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  // Start listening immediately so /api/health can explain a database problem,
  // then connect with retries in the background.
  app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("FreshRoute Backend Started");
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/api/health`);
    console.log(`Allowed origins: ${allowedOrigins.join(", ")}`);
    console.log("--------------------------------");
  });

  connectDB().then((ok) => {
    if (!ok) {
      console.error("[db] Could not connect. The API stays up and returns 503 until MongoDB is reachable. Run: npm run diagnose:db");
      // Keep trying in the background every 30s.
      const timer = setInterval(async () => {
        if (await connectDB({ retries: 1 })) clearInterval(timer);
      }, 30000);
      timer.unref();
    }
  });
}

module.exports = app;
