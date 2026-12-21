const mongoose = require("mongoose");

/**
 * MongoDB connection management for FreshRoute.
 *
 * - Validates MONGO_URI before connecting (never logs credentials).
 * - Uses explicit, bounded timeouts so failures surface quickly and clearly.
 * - Verifies the connection with a real `ping` round trip instead of trusting
 *   that `mongoose.connect()` resolved (the symptom in the bug report was
 *   "connected successfully" followed by failing queries).
 * - Retries with exponential back-off and keeps the HTTP server alive, so the
 *   API can report "database unavailable" (503) rather than crashing.
 * - TLS stays fully enabled with certificate verification (the default for
 *   mongodb+srv:// URIs). Nothing here relaxes TLS.
 */

const CONNECT_OPTIONS = {
  serverSelectionTimeoutMS: 15000,
  connectTimeoutMS: 15000,
  socketTimeoutMS: 45000,
  maxPoolSize: 10,
  minPoolSize: 0,
  retryWrites: true,
  // Fail fast instead of silently buffering queries when the DB is down.
  bufferCommands: false
};

let listenersAttached = false;
let lastError = null;
let connecting = null;

const maskUri = (uri = "") => uri.replace(/\/\/([^:/@]+):([^@]*)@/, "//$1:****@");

const validateUri = (uri) => {
  if (!uri || typeof uri !== "string" || !uri.trim()) {
    return "MONGO_URI is not set. Copy backend/.env.example to backend/.env and fill it in.";
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri.trim())) {
    return "MONGO_URI must start with mongodb:// or mongodb+srv://";
  }
  if (/[<>]/.test(uri)) {
    return "MONGO_URI still contains a <placeholder> such as <password>. Replace it with the real value.";
  }
  return null;
};

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("disconnected", () => console.warn("[db] disconnected"));
  mongoose.connection.on("reconnected", () => console.log("[db] reconnected"));
  mongoose.connection.on("error", (err) => {
    lastError = err;
    console.error("[db] connection error:", err.message);
  });
};

const hintFor = (error) => {
  const message = `${error?.message || ""} ${error?.cause?.message || ""}`;

  if (/alert number 80|alert internal error|ssl3_read_bytes/i.test(message)) {
    return (
      "TLS handshake was rejected by the Atlas edge. The most common cause is that your current " +
      "public IP address is not in Atlas > Network Access > IP Access List (Atlas drops the handshake " +
      "with TLS alert 80 instead of a readable error). Also check that the cluster is not paused. " +
      "Run `npm run diagnose:db` for a step-by-step check."
    );
  }
  if (/ENOTFOUND|ECONNREFUSED|querySrv|EAI_AGAIN/i.test(message)) {
    return "DNS/SRV lookup failed. Check your internet connection, VPN/proxy and DNS server (try 8.8.8.8 or 1.1.1.1). Run `npm run diagnose:db`.";
  }
  if (/bad auth|authentication failed/i.test(message)) {
    return "Atlas rejected the username/password. Check the database user and URL-encode special characters in the password.";
  }
  return null;
};

const pingDatabase = async () => {
  await mongoose.connection.db.admin().ping();
};

const connectOnce = async (uri) => {
  attachListeners();
  await mongoose.connect(uri, CONNECT_OPTIONS);
  await pingDatabase();
};

/**
 * Connect with retries. Resolves true when connected, false when all attempts
 * failed. Never calls process.exit so callers decide what to do.
 */
const connectDB = async ({ retries = 5, baseDelayMs = 2000 } = {}) => {
  if (connecting) return connecting;

  connecting = (async () => {
    const uri = process.env.MONGO_URI;
    const invalid = validateUri(uri);

    if (invalid) {
      lastError = new Error(invalid);
      console.error(`[db] ${invalid}`);
      return false;
    }

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`[db] connecting to ${maskUri(uri)} (attempt ${attempt}/${retries})`);
        await connectOnce(uri);
        lastError = null;
        console.log(`MongoDB connected successfully (database: ${mongoose.connection.name})`);
        return true;
      } catch (error) {
        lastError = error;
        console.error(`[db] attempt ${attempt} failed: ${error.message}`);
        const hint = hintFor(error);
        if (hint) console.error(`[db] hint: ${hint}`);

        try {
          await mongoose.disconnect();
        } catch (_) {
          /* ignore */
        }

        if (attempt < retries) {
          const delay = baseDelayMs * 2 ** (attempt - 1);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    return false;
  })();

  try {
    return await connecting;
  } finally {
    connecting = null;
  }
};

const isDbReady = () => mongoose.connection.readyState === 1;

const getDbStatus = () => ({
  connected: isDbReady(),
  state: ["disconnected", "connected", "connecting", "disconnecting"][mongoose.connection.readyState] || "unknown",
  database: isDbReady() ? mongoose.connection.name : null,
  error: isDbReady() ? null : lastError ? lastError.message : null,
  hint: isDbReady() ? null : hintFor(lastError)
});

module.exports = connectDB;
module.exports.connectDB = connectDB;
module.exports.isDbReady = isDbReady;
module.exports.getDbStatus = getDbStatus;
module.exports.pingDatabase = pingDatabase;
module.exports.maskUri = maskUri;
module.exports.validateUri = validateUri;
module.exports.CONNECT_OPTIONS = CONNECT_OPTIONS;
