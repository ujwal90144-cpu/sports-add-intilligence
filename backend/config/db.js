const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const config = require("./env");

function resolveSslConfig(connectionString) {
  if (process.env.DATABASE_SSL === "false") {
    return false;
  }
  if (
    process.env.DATABASE_SSL === "true" ||
    /sslmode=require/i.test(connectionString)
  ) {
    return { rejectUnauthorized: false };
  }
  const isLocalHost = /@(localhost|127\.0\.0\.1|postgres)(:|\/|$)/i.test(
    connectionString
  );
  if (config.nodeEnv === "production" && !isLocalHost) {
    return { rejectUnauthorized: false };
  }
  return false;
}

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: resolveSslConfig(config.databaseUrl),
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (err) => {
  console.error("[postgres] Unexpected pool error:", err.message);
});

async function query(text, params = []) {
  return pool.query(text, params);
}

async function checkDatabaseHealth() {
  try {
    await pool.query("SELECT 1");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

function resolveDatabaseSqlPath(filename) {
  const candidates = [
    path.resolve(__dirname, `../../database/${filename}`),
    path.resolve(__dirname, `../database/${filename}`),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

async function initializeDatabase({ retries = 8, delayMs = 2000 } = {}) {
  if (!config.autoInitSchema) {
    return;
  }

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await pool.query("SELECT 1");
      const schemaPath = resolveDatabaseSqlPath("schema.sql");
      const seedPath = resolveDatabaseSqlPath("seed.sql");

      if (schemaPath) {
        const schemaSql = fs.readFileSync(schemaPath, "utf8");
        await pool.query(schemaSql);
      }
      if (seedPath) {
        const seedSql = fs.readFileSync(seedPath, "utf8");
        await pool.query(seedSql);
      }
      console.log("[postgres] Schema and seed verified.");
      return;
    } catch (error) {
      console.warn(
        `[postgres] Database initialization attempt ${attempt}/${retries} failed: ${error.message}`
      );
      if (attempt === retries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

module.exports = {
  pool,
  query,
  checkDatabaseHealth,
  initializeDatabase,
};
