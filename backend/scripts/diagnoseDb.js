/**
 * Step-by-step MongoDB Atlas connectivity diagnosis.  Usage:  npm run diagnose:db
 * Keeps TLS verification ON everywhere - it only observes and reports.
 */
require("dotenv").config();
const dns = require("dns").promises;
const tls = require("tls");
const https = require("https");
const mongoose = require("mongoose");
const { maskUri, validateUri, CONNECT_OPTIONS } = require("../config/db");

const ok = (m) => console.log(`  [ OK ] ${m}`);
const bad = (m) => console.log(`  [FAIL] ${m}`);
const info = (m) => console.log(`         ${m}`);

const probeTls = (host, port = 27017) =>
  new Promise((resolve) => {
    const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: true, timeout: 10000 }, () => {
      const result = { ok: true, protocol: socket.getProtocol(), cert: socket.getPeerCertificate()?.subject?.CN };
      socket.end();
      resolve(result);
    });
    socket.on("timeout", () => { socket.destroy(); resolve({ ok: false, error: "timeout" }); });
    socket.on("error", (e) => resolve({ ok: false, error: e.message }));
  });

const publicIp = () =>
  new Promise((resolve) => {
    https
      .get("https://api.ipify.org", { timeout: 5000 }, (res) => {
        let d = "";
        res.on("data", (c) => (d += c));
        res.on("end", () => resolve(d.trim()));
      })
      .on("error", () => resolve(null))
      .on("timeout", function () { this.destroy(); resolve(null); });
  });

(async () => {
  console.log(`Node ${process.version}, OpenSSL ${process.versions.openssl}, mongoose ${mongoose.version}`);
  console.log(`Driver: mongodb ${require("mongodb/package.json").version}\n`);

  console.log("1. Environment");
  const uri = process.env.MONGO_URI;
  const problem = validateUri(uri);
  if (problem) { bad(problem); process.exit(1); }
  ok(`MONGO_URI loaded: ${maskUri(uri)}`);

  let hosts = [];
  console.log("\n2. DNS");
  try {
    const url = new URL(uri.replace(/^mongodb(\+srv)?:/, "http:"));
    if (uri.startsWith("mongodb+srv://")) {
      const srv = await dns.resolveSrv(`_mongodb._tcp.${url.hostname}`);
      hosts = srv.map((r) => ({ host: r.name, port: r.port }));
      ok(`SRV lookup returned ${hosts.length} host(s)`);
      hosts.forEach((h) => info(`${h.host}:${h.port}`));
    } else {
      hosts = uri.replace(/^mongodb:\/\/[^@]*@/, "").split("/")[0].split(",").map((h) => ({ host: h.split(":")[0], port: Number(h.split(":")[1]) || 27017 }));
      ok(`Using ${hosts.length} host(s) from the URI`);
    }
  } catch (e) {
    bad(`DNS/SRV lookup failed: ${e.code || e.message}`);
    info("Check internet/VPN/proxy; try DNS 8.8.8.8 or 1.1.1.1; some networks block SRV lookups.");
  }

  console.log("\n3. Your public IP (must be in Atlas > Network Access)");
  const ip = await publicIp();
  if (ip) { ok(`Public IP seen from the internet: ${ip}`); info("Add this IP (or your current IP) to the Atlas IP Access List."); }
  else info("Could not determine public IP (offline or blocked).");

  console.log("\n4. TLS handshake to each Atlas node (certificate verification ON)");
  let tlsFailures = 0;
  for (const h of hosts) {
    const r = await probeTls(h.host, h.port);
    if (r.ok) ok(`${h.host}: ${r.protocol}`);
    else {
      tlsFailures++;
      bad(`${h.host}: ${r.error}`);
      if (/alert number 80|internal error|ssl3_read_bytes/i.test(r.error))
        info("TLS alert 80 = Atlas closed the handshake. Typical causes: IP not in Atlas Access List, or cluster paused.");
    }
  }

  console.log("\n5. Mongoose connect + ping");
  try {
    await mongoose.connect(uri, CONNECT_OPTIONS);
    await mongoose.connection.db.admin().ping();
    ok(`Connected and pinged database "${mongoose.connection.name}"`);
    const cols = await mongoose.connection.db.listCollections().toArray();
    for (const c of cols) {
      const n = await mongoose.connection.db.collection(c.name).countDocuments();
      info(`${c.name}: ${n} documents`);
    }
  } catch (e) {
    bad(e.message);
    console.log("\nLikely fixes, in order:");
    console.log("  1) Atlas > Network Access: add your current IP (or 0.0.0.0/0 temporarily for testing only).");
    console.log("  2) Atlas > Database: make sure the cluster is not paused (free clusters pause after inactivity).");
    console.log("  3) Disable VPN / antivirus HTTPS scanning, or try another network (mobile hotspot).");
    console.log("  4) Use Node 20 or 22 LTS and keep `npm i mongoose@latest` so the driver supports current Atlas TLS.");
    console.log("  5) Confirm username/password (URL-encode special characters) and the database name in the URI.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
})();
