const jwt = require("jsonwebtoken");
const config = require("../config/env");
const userModel = require("../models/userModel");
const { AppError } = require("../utils/errors");

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

async function resolveUserFromToken(token) {
  const decoded = jwt.verify(token, config.jwtSecret);
  const user = await userModel.findById(decoded.sub);
  if (!user) {
    throw new AppError("Authenticated user no longer exists", 401, "UNAUTHORIZED");
  }
  return user;
}

async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError("Authentication token is required", 401, "UNAUTHORIZED");
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    if (error.name === "TokenExpiredError") {
      return next(new AppError("Session expired. Please log in again.", 401, "TOKEN_EXPIRED"));
    }
    return next(new AppError("Invalid authentication token", 401, "INVALID_TOKEN"));
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      req.user = await resolveUserFromToken(token);
    } else {
      req.user = null;
    }
  } catch (_err) {
    req.user = null;
  }
  return next();
}

module.exports = {
  requireAuth,
  optionalAuth,
};
