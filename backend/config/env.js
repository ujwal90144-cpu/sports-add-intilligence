const path = require("path");
const crypto = require("crypto");
const dotenv = require("dotenv");

// Load backend/.env first, then workspace root .env if present
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const nodeEnv = process.env.NODE_ENV || "development";
let jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  if (nodeEnv === "production") {
    throw new Error("JWT_SECRET environment variable is required in production");
  }
  jwtSecret = crypto.randomBytes(32).toString("hex");
  console.warn(
    "[config] JWT_SECRET not set; using ephemeral development secret. Set JWT_SECRET in .env for persistent sessions."
  );
}

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  databaseUrl:
    process.env.DATABASE_URL ||
    `postgresql://${process.env.POSTGRES_USER || "postgres"}:${
      process.env.POSTGRES_PASSWORD || "postgres_dev_password"
    }@${process.env.POSTGRES_HOST || "localhost"}:${
      process.env.POSTGRES_PORT || 5432
    }/${process.env.POSTGRES_DB || "sports_odds_db"}`,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "24h",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  frontendUrl: (
    process.env.FRONTEND_URL ||
    process.env.CORS_ORIGIN?.split(",")[0] ||
    "http://localhost:5173"
  )
    .trim()
    .replace(/\/+$/, ""),
  pythonServiceUrl: (() => {
    const raw = (process.env.PYTHON_SERVICE_URL || "http://localhost:8000")
      .trim()
      .replace(/\/+$/, "");
    if (/^https?:\/\//i.test(raw)) return raw;
    return /^(localhost|127\.0\.0\.1|python-service)(:|$)/i.test(raw)
      ? `http://${raw}`
      : `https://${raw}`;
  })(),
  oddsCacheTtlSeconds: Number(process.env.ODDS_CACHE_TTL_SECONDS) || 300,
  useBatchOdds: (process.env.USE_BATCH_ODDS || "true").toLowerCase() === "true",
  autoInitSchema:
    (process.env.SCHEMA_AUTO_INIT || "true").toLowerCase() === "true",
  resetTokenTtlMinutes: Number(process.env.RESET_TOKEN_TTL_MINUTES) || 15,
  exposeDemoResetLink:
    (process.env.EXPOSE_DEMO_RESET_LINK || "true").toLowerCase() === "true",
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: (process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@oddspulse.ai",
  },
};

module.exports = config;
