const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config/env");
const userModel = require("../models/userModel");
const passwordResetModel = require("../models/passwordResetModel");
const emailService = require("../services/emailService");
const { AppError } = require("../utils/errors");
const {
  validateRegisterInput,
  validateLoginInput,
  validateForgotPasswordInput,
  validateResetPasswordInput,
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

function hashResetToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function resolveFrontendBaseUrl(req) {
  const originHeader = req.get("origin");
  if (originHeader && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/+$/, "");
  }
  return config.frontendUrl;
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

async function forgotPassword(req, res, next) {
  try {
    const { email } = validateForgotPasswordInput(req.body || {});
    const user = await userModel.findByEmail(email);

    const genericMessage = `If an account is registered for ${email}, a password reset link valid for ${config.resetTokenTtlMinutes} minutes has been generated.`;

    if (!user) {
      return res.status(200).json({ message: genericMessage });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);

    await passwordResetModel.invalidateActiveTokensForUser(user.id);
    const saved = await passwordResetModel.createResetToken({
      userId: user.id,
      tokenHash,
      ttlMinutes: config.resetTokenTtlMinutes,
    });

    const resetPath = `/reset-password?token=${rawToken}`;
    const resetUrl = `${resolveFrontendBaseUrl(req)}${resetPath}`;

    let emailResult = { sent: false, reason: "SMTP_NOT_CONFIGURED" };
    if (emailService.isSmtpConfigured()) {
      try {
        emailResult = await emailService.sendPasswordResetEmail({
          toEmail: user.email,
          username: user.username,
          resetUrl,
          ttlMinutes: config.resetTokenTtlMinutes,
        });
      } catch (mailError) {
        throw new AppError(
          `Unable to deliver reset email via SMTP: ${mailError.message}`,
          502,
          "EMAIL_DELIVERY_FAILED"
        );
      }
    } else if (config.nodeEnv !== "test") {
      console.log(`[auth] SMTP not configured. Password reset link for ${user.email}: ${resetUrl}`);
    }

    const payload = {
      message: emailResult.sent
        ? `Password reset email sent to ${user.email}. Please check your inbox (valid for ${config.resetTokenTtlMinutes} minutes).`
        : genericMessage,
      email_sent: emailResult.sent,
      expires_at: saved.expires_at,
    };

    if (!emailResult.sent && config.exposeDemoResetLink) {
      payload.reset_path = resetPath;
      payload.reset_url = resetUrl;
      payload.expires_in_minutes = config.resetTokenTtlMinutes;
    }

    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
}

async function verifyResetToken(req, res, next) {
  try {
    const rawToken = (req.query?.token || req.params?.token || "").trim();
    if (!rawToken) {
      throw new AppError("Reset token is required", 400, "MISSING_RESET_TOKEN");
    }

    const tokenHash = hashResetToken(rawToken);
    const tokenRecord = await passwordResetModel.findValidTokenByHash(tokenHash);

    if (!tokenRecord) {
      throw new AppError(
        "This password reset link is invalid or has expired.",
        400,
        "INVALID_RESET_TOKEN"
      );
    }

    return res.status(200).json({
      valid: true,
      email: tokenRecord.email,
      expires_at: tokenRecord.expires_at,
    });
  } catch (error) {
    return next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, password } = validateResetPasswordInput(req.body || {});
    const tokenHash = hashResetToken(token);
    const tokenRecord = await passwordResetModel.findValidTokenByHash(tokenHash);

    if (!tokenRecord) {
      throw new AppError(
        "This password reset token is invalid or has expired. Please request a new reset link.",
        400,
        "INVALID_RESET_TOKEN"
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await userModel.updatePasswordHash(tokenRecord.user_id, passwordHash);
    await passwordResetModel.consumeResetToken(tokenRecord.id);
    await passwordResetModel.invalidateActiveTokensForUser(tokenRecord.user_id);

    return res.status(200).json({
      message: "Password updated successfully. You can now sign in with your new password.",
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  verifyResetToken,
  resetPassword,
};
