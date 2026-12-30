const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const config = require("./config/env");
const db = require("./config/db");
const pythonOddsService = require("./services/pythonOddsService");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");
const { createRateLimiter } = require("./middleware/rateLimitMiddleware");

const authRoutes = require("./routes/authRoutes");
const matchRoutes = require("./routes/matchRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const agentRoutes = require("./routes/agentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = config.corsOrigin
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(
    createRateLimiter({
      windowMs: 15 * 60 * 1000,
      max: 400,
      message: "API rate limit exceeded. Please retry in a moment.",
    })
  );

  // Lightweight request trace
  app.use((req, _res, next) => {
    if (config.nodeEnv !== "test") {
      console.log(`[http] ${req.method} ${req.originalUrl}`);
    }
    next();
  });

  const healthHandler = async (_req, res) => {
    const [dbHealth, pyHealth] = await Promise.all([
      db.checkDatabaseHealth(),
      pythonOddsService.checkPythonHealth(),
    ]);
    const statusCode = dbHealth.ok ? 200 : 503;
    return res.status(statusCode).json({
      status: dbHealth.ok ? "ok" : "degraded",
      service: "sports-odds-backend",
      database: dbHealth,
      python_service: pyHealth,
      timestamp: new Date().toISOString(),
    });
  };

  app.get("/health", healthHandler);
  app.get("/api/health", healthHandler);

  // Mount versioned /api routes and root-level convenience aliases matching assessment specs
  app.use("/api/auth", authRoutes);
  app.use("/auth", authRoutes);

  app.use("/api/matches", matchRoutes);
  app.use("/matches", matchRoutes);

  app.use("/api/favorites", favoriteRoutes);
  app.use("/favorites", favoriteRoutes);

  app.use("/api/agent", agentRoutes);
  app.use("/agent", agentRoutes);

  app.use("/api/dashboard", dashboardRoutes);
  app.use("/dashboard", dashboardRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  try {
    await db.initializeDatabase();
    const app = createApp();
    app.listen(config.port, () => {
      console.log(
        `[server] Sports Odds Backend listening on http://localhost:${config.port}`
      );
      console.log(`[server] Python AI Service target: ${config.pythonServiceUrl}`);
    });
  } catch (error) {
    console.error("[server] Fatal startup failure:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { createApp, startServer };
