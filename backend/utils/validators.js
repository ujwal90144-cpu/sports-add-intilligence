const { AppError } = require("./errors");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput({ username, email, password }) {
  const errors = [];
  if (!username || typeof username !== "string" || username.trim().length < 3) {
    errors.push("Username must be at least 3 characters");
  }
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    errors.push("Valid email address is required");
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    errors.push("Password must be at least 6 characters");
  }
  if (errors.length > 0) {
    throw new AppError(errors.join("; "), 400, "VALIDATION_ERROR", errors);
  }
  return {
    username: username.trim(),
    email: email.trim().toLowerCase(),
    password,
  };
}

function validateLoginInput({ email, username, identifier, password }) {
  const loginKey = (email || identifier || username || "").trim();
  if (!loginKey || !password) {
    throw new AppError(
      "Email (or username) and password are required",
      400,
      "VALIDATION_ERROR"
    );
  }
  return { loginKey, password };
}

function validateCreateMatchInput(body) {
  const errors = [];
  const sport = typeof body.sport === "string" ? body.sport.trim() : "";
  const league = typeof body.league === "string" ? body.league.trim() : "";
  const teamA = typeof body.teamA === "string" ? body.teamA.trim() : "";
  const teamB = typeof body.teamB === "string" ? body.teamB.trim() : "";
  const venue = typeof body.venue === "string" ? body.venue.trim() : null;
  const ratingA = Number(body.teamA_rating);
  const ratingB = Number(body.teamB_rating);
  const winsA = body.teamA_past_wins !== undefined ? Number(body.teamA_past_wins) : 0;
  const winsB = body.teamB_past_wins !== undefined ? Number(body.teamB_past_wins) : 0;
  const startTime = body.start_time ? new Date(body.start_time) : null;

  if (!sport) errors.push("sport is required");
  if (!league) errors.push("league is required");
  if (!teamA) errors.push("teamA is required");
  if (!teamB) errors.push("teamB is required");
  if (teamA && teamB && teamA.toLowerCase() === teamB.toLowerCase()) {
    errors.push("teamA and teamB must be different teams");
  }
  if (!Number.isFinite(ratingA) || ratingA <= 0 || ratingA > 3000) {
    errors.push("teamA_rating must be a number between 1 and 3000");
  }
  if (!Number.isFinite(ratingB) || ratingB <= 0 || ratingB > 3000) {
    errors.push("teamB_rating must be a number between 1 and 3000");
  }
  if (!Number.isInteger(winsA) || winsA < 0) {
    errors.push("teamA_past_wins must be a non-negative integer");
  }
  if (!Number.isInteger(winsB) || winsB < 0) {
    errors.push("teamB_past_wins must be a non-negative integer");
  }
  if (!startTime || Number.isNaN(startTime.getTime())) {
    errors.push("Valid start_time ISO timestamp is required");
  }

  if (errors.length > 0) {
    throw new AppError(errors.join("; "), 400, "VALIDATION_ERROR", errors);
  }

  return {
    sport,
    league,
    teamA,
    teamB,
    teamA_rating: ratingA,
    teamB_rating: ratingB,
    teamA_past_wins: winsA,
    teamB_past_wins: winsB,
    venue,
    start_time: startTime.toISOString(),
  };
}

function validateForgotPasswordInput({ email }) {
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError("Please enter a valid email address", 400, "VALIDATION_ERROR");
  }
  return { email: email.trim().toLowerCase() };
}

function validateResetPasswordInput({ token, password, confirmPassword }) {
  const errors = [];
  if (!token || typeof token !== "string" || token.trim().length < 16) {
    errors.push("Valid password reset token is required");
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    errors.push("New password must be at least 6 characters");
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.push("Passwords do not match");
  }
  if (errors.length > 0) {
    throw new AppError(errors.join("; "), 400, "VALIDATION_ERROR", errors);
  }
  return {
    token: token.trim(),
    password,
  };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateCreateMatchInput,
  validateForgotPasswordInput,
  validateResetPasswordInput,
};
