const test = require("node:test");
const assert = require("node:assert/strict");
const {
  validateRegisterInput,
  validateLoginInput,
  validateCreateMatchInput,
  validateForgotPasswordInput,
  validateResetPasswordInput,
} = require("../utils/validators");
const { computeOddsInputHash } = require("../utils/hash");

test("validateRegisterInput normalizes email and validates password length", () => {
  const result = validateRegisterInput({
    username: " analyst_one ",
    email: " Analyst@Example.com ",
    password: "secret123",
  });
  assert.equal(result.username, "analyst_one");
  assert.equal(result.email, "analyst@example.com");

  assert.throws(
    () =>
      validateRegisterInput({
        username: "ab",
        email: "bad-email",
        password: "123",
      }),
    /VALIDATION_ERROR|Username must be/
  );
});

test("validateLoginInput accepts email or username", () => {
  const res = validateLoginInput({
    email: "user@test.com",
    password: "password123",
  });
  assert.equal(res.loginKey, "user@test.com");
});

test("validateCreateMatchInput enforces distinct teams and valid ratings", () => {
  const valid = validateCreateMatchInput({
    sport: "Football",
    league: "Premier League",
    teamA: "Arsenal",
    teamB: "Chelsea",
    teamA_rating: 87,
    teamB_rating: 78,
    teamA_past_wins: 22,
    teamB_past_wins: 15,
    start_time: "2026-12-31T19:30:00Z",
  });
  assert.equal(valid.teamA, "Arsenal");
  assert.equal(valid.teamA_rating, 87);

  assert.throws(() =>
    validateCreateMatchInput({
      sport: "Football",
      league: "Premier League",
      teamA: "Arsenal",
      teamB: "arsenal",
      teamA_rating: 87,
      teamB_rating: 78,
      start_time: "2026-12-31T19:30:00Z",
    })
  );
});

test("computeOddsInputHash changes when team ratings change", () => {
  const base = {
    team_a: "Team A",
    team_b: "Team B",
    team_a_rating: 75,
    team_b_rating: 68,
    team_a_past_wins: 10,
    team_b_past_wins: 8,
    sport: "Football",
  };
  const h1 = computeOddsInputHash(base);
  const h2 = computeOddsInputHash({ ...base, team_a_rating: 78 });
  assert.notEqual(h1, h2);
});

test("validateForgotPasswordInput and validateResetPasswordInput validate inputs", () => {
  const forgot = validateForgotPasswordInput({ email: " User@Example.com " });
  assert.equal(forgot.email, "user@example.com");
  assert.throws(() => validateForgotPasswordInput({ email: "invalid" }));

  const reset = validateResetPasswordInput({
    token: "abcdef1234567890abcdef1234567890",
    password: "NewPassword123!",
    confirmPassword: "NewPassword123!",
  });
  assert.equal(reset.password, "NewPassword123!");
  assert.throws(() =>
    validateResetPasswordInput({
      token: "abcdef1234567890abcdef1234567890",
      password: "NewPassword123!",
      confirmPassword: "DifferentPassword",
    })
  );
});

test("createRateLimiter enforces max requests and sets headers", () => {
  process.env.ENABLE_TEST_RATE_LIMIT = "true";
  const { createRateLimiter } = require("../middleware/rateLimitMiddleware");
  const limiter = createRateLimiter({ windowMs: 60000, max: 2 });

  const makeReq = () => ({ ip: "10.0.0.99" });
  const makeRes = () => {
    const headers = {};
    return {
      headers,
      setHeader(k, v) {
        headers[k] = v;
      },
    };
  };

  let nextErr = null;
  limiter(makeReq(), makeRes(), (err) => {
    nextErr = err || null;
  });
  assert.equal(nextErr, null);

  limiter(makeReq(), makeRes(), (err) => {
    nextErr = err || null;
  });
  assert.equal(nextErr, null);

  limiter(makeReq(), makeRes(), (err) => {
    nextErr = err || null;
  });
  assert.ok(nextErr);
  assert.equal(nextErr.statusCode, 429);
  delete process.env.ENABLE_TEST_RATE_LIMIT;
});
