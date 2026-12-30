const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config/env");
const userModel = require("../models/userModel");
const { AppError } = require("../utils/errors");
const {
  validateRegisterInput,
  validateLoginInput,
} = require("../utils/validators");

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function register(req, res, next) {
  try {
    const { username, email, password } = validateRegisterInput(req.body || {});

    const existingEmail = await userModel.findByEmail(email);
    if (existingEmail) {
      throw new AppError("An account with this email already exists", 409, "EMAIL_EXISTS");
    }

    const existingUsername = await userModel.findByUsername(username);
    if (existingUsername) {
      throw new AppError("This username is already taken", 409, "USERNAME_EXISTS");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await userModel.createUser({
      username,
      email,
      passwordHash,
      role: "analyst",
    });

    const token = signAuthToken(user);
    return res.status(201).json({
      message: "User registered successfully",
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { loginKey, password } = validateLoginInput(req.body || {});
    const userRecord = await userModel.findByIdentifier(loginKey);

    if (!userRecord) {
      throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const isMatch = await bcrypt.compare(password, userRecord.password_hash);
    if (!isMatch) {
      throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const user = {
      id: userRecord.id,
      username: userRecord.username,
      email: userRecord.email,
      role: userRecord.role,
      created_at: userRecord.created_at,
    };

    const token = signAuthToken(user);
    return res.status(200).json({
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = {
  register,
  login,
  getMe,
};
