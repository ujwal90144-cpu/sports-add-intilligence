const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

// Set test environment variables before importing backend modules
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-jwt-secret-key-for-integration-suite";
process.env.PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || "http://127.0.0.1:8000";
process.env.SCHEMA_AUTO_INIT = "false";

const db = require("../config/db");
const { createApp } = require("../server");

/**
 * In-memory PostgreSQL query stub used ONLY when running Node integration tests
 * in an environment without a live Postgres server. All business logic,
 * Express routing, JWT verification, bcrypt hashing, caching flow, AI Agent
 * reasoning, and HTTP calls to the real Python FastAPI service execute unmodified.
 */
function installMockDatabaseLayer() {
  const users = [];
  const teams = [];
  const matches = [
    {
      id: 1,
      sport: "Football",
      league: "Premier League",
      team_a: "Arsenal",
      team_b: "Manchester City",
      team_a_rating: "87.00",
      team_b_rating: "89.00",
      team_a_past_wins: 22,
      team_b_past_wins: 24,
      venue: "Emirates Stadium",
      status: "upcoming",
      start_time: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 2,
      sport: "Football",
      league: "Champions League",
      team_a: "Paris Saint-Germain",
      team_b: "Club Brugge",
      team_a_rating: "86.00",
      team_b_rating: "62.00",
      team_a_past_wins: 21,
      team_b_past_wins: 8,
      venue: "Parc des Princes",
      status: "upcoming",
      start_time: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
      created_at: new Date().toISOString(),
    },
    {
      id: 3,
      sport: "Ice Hockey",
      league: "NHL",
      team_a: "Edmonton Oilers",
      team_b: "Florida Panthers",
      team_a_rating: "82.00",
      team_b_rating: "81.00",
      team_a_past_wins: 34,
      team_b_past_wins: 33,
      venue: "Rogers Place",
      status: "upcoming",
      start_time: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      created_at: new Date().toISOString(),
    },
  ];
  const oddsCache = new Map();
  const favorites = [];
  const agentQueries = [];

  db.query = async (sql, params = []) => {
    const text = sql.replace(/\s+/g, " ").trim();

    if (text === "SELECT 1") {
      return { rows: [{ "?column?": 1 }], rowCount: 1 };
    }

    if (text.startsWith("INSERT INTO users")) {
      const [username, email, password_hash, role] = params;
      const user = {
        id: users.length + 1,
        username,
        email,
        password_hash,
        role,
        created_at: new Date().toISOString(),
      };
      users.push(user);
      return { rows: [{ ...user }], rowCount: 1 };
    }

    if (text.includes("FROM users") && text.includes("LOWER(email)")) {
      const val = params[0].toLowerCase();
      const found = users.find(
        (u) => u.email.toLowerCase() === val || u.username.toLowerCase() === val
      );
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    if (text.includes("FROM users") && text.includes("LOWER(username)")) {
      const val = params[0].toLowerCase();
      const found = users.find((u) => u.username.toLowerCase() === val);
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    if (text.includes("FROM users") && text.includes("WHERE id = $1")) {
      const found = users.find((u) => u.id === Number(params[0]));
      if (!found) return { rows: [], rowCount: 0 };
      const { password_hash: _pw, ...safeUser } = found;
      return { rows: [safeUser], rowCount: 1 };
    }

    if (text.includes("FROM matches m")) {
      return { rows: matches.map((m) => ({ ...m })), rowCount: matches.length };
    }

    if (text.includes("FROM matches WHERE id = $1")) {
      const found = matches.find((m) => m.id === Number(params[0]));
      return { rows: found ? [{ ...found }] : [], rowCount: found ? 1 : 0 };
    }

    if (text.startsWith("INSERT INTO teams")) {
      const [name, sport, league, rating, past_wins] = params;
      let existing = teams.find(
        (t) => t.name === name && t.sport === sport && t.league === league
      );
      if (!existing) {
        existing = { id: teams.length + 1, name, sport, league, rating, past_wins };
        teams.push(existing);
      }
      return { rows: [{ id: existing.id }], rowCount: 1 };
    }

    if (text.startsWith("INSERT INTO matches")) {
      const [
        sport,
        league,
        _taId,
        _tbId,
        team_a,
        team_b,
        team_a_rating,
        team_b_rating,
        team_a_past_wins,
        team_b_past_wins,
        venue,
        start_time,
      ] = params;
      const created = {
        id: matches.length + 1,
        sport,
        league,
        team_a,
        team_b,
        team_a_rating,
        team_b_rating,
        team_a_past_wins,
        team_b_past_wins,
        venue,
        status: "upcoming",
        start_time,
        created_at: new Date().toISOString(),
      };
      matches.push(created);
      return { rows: [{ ...created }], rowCount: 1 };
    }

    if (text.includes("FROM odds_cache")) {
      const ids = params[0] || [];
      const rows = [];
      for (const id of ids) {
        const entry = oddsCache.get(id);
        if (entry && entry.expires_at_ms > Date.now()) {
          rows.push(entry);
        }
      }
      return { rows, rowCount: rows.length };
    }

    if (text.startsWith("INSERT INTO odds_cache")) {
      const [
        match_id,
        team_a_win_prob,
        team_b_win_prob,
        draw_prob,
        odds_team_a,
        odds_team_b,
        odds_draw,
        model_version,
        input_hash,
        ttlSeconds,
      ] = params;
      const nowIso = new Date().toISOString();
      oddsCache.set(match_id, {
        match_id,
        team_a_win_prob,
        team_b_win_prob,
        draw_prob,
        odds_team_a,
        odds_team_b,
        odds_draw,
        model_version,
        input_hash,
        calculated_at: nowIso,
        expires_at_ms: Date.now() + Number(ttlSeconds) * 1000,
      });
      return { rows: [{ calculated_at: nowIso }], rowCount: 1 };
    }

    if (text.startsWith("DELETE FROM odds_cache")) {
      if (params[0]) {
        oddsCache.delete(Number(params[0]));
      } else {
        oddsCache.clear();
      }
      return { rows: [], rowCount: 1 };
    }

    if (text.includes("SELECT match_id FROM favorites")) {
      const rows = favorites
        .filter((f) => f.user_id === Number(params[0]))
        .map((f) => ({ match_id: f.match_id }));
      return { rows, rowCount: rows.length };
    }

    if (text.includes("FROM favorites f INNER JOIN matches m")) {
      const rows = favorites
        .filter((f) => f.user_id === Number(params[0]))
        .map((f) => {
          const m = matches.find((item) => item.id === f.match_id);
          return m ? { ...m, favorited_at: f.created_at } : null;
        })
        .filter(Boolean);
      return { rows, rowCount: rows.length };
    }

    if (text.startsWith("INSERT INTO favorites")) {
      const [user_id, match_id] = params;
      const exists = favorites.find(
        (f) => f.user_id === user_id && f.match_id === match_id
      );
      if (exists) return { rows: [], rowCount: 0 };
      const fav = {
        id: favorites.length + 1,
        user_id,
        match_id,
        created_at: new Date().toISOString(),
      };
      favorites.push(fav);
      return { rows: [fav], rowCount: 1 };
    }

    if (text.startsWith("DELETE FROM favorites")) {
      const [user_id, match_id] = params;
      const idx = favorites.findIndex(
        (f) => f.user_id === user_id && f.match_id === match_id
      );
      if (idx === -1) return { rows: [], rowCount: 0 };
      const [removed] = favorites.splice(idx, 1);
      return { rows: [{ id: removed.id }], rowCount: 1 };
    }

    if (text.startsWith("INSERT INTO agent_queries")) {
      agentQueries.push({
        id: agentQueries.length + 1,
        user_id: params[0],
        query: params[1],
        answer: params[2],
        intent: params[3],
        tools_used: JSON.parse(params[4] || "[]"),
        created_at: new Date().toISOString(),
      });
      return { rows: [], rowCount: 1 };
    }

    if (text.includes("FROM agent_queries")) {
      const rows = agentQueries
        .filter((q) => q.user_id === Number(params[0]))
        .reverse();
      return { rows, rowCount: rows.length };
    }

    throw new Error(`Unhandled mock DB SQL: ${text}`);
  };
}

async function startTestServer() {
  installMockDatabaseLayer();
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  return {
    server,
    baseUrl: `http://127.0.0.1:${addr.port}`,
  };
}

async function checkPythonReachable() {
  try {
    const res = await fetch(`${process.env.PYTHON_SERVICE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

test("Full Node.js + Python FastAPI end-to-end API flow", async (t) => {
  const pythonUp = await checkPythonReachable();
  if (!pythonUp) {
    t.skip("Python AI service is not running on PYTHON_SERVICE_URL");
    return;
  }

  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  // 1. Protected routes must reject unauthenticated requests
  const unauthFav = await fetch(`${baseUrl}/api/favorites`);
  assert.equal(unauthFav.status, 401);

  const unauthMe = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(unauthMe.status, 401);

  // 2. User registration & JWT issuance
  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: "senior_analyst",
      email: "analyst@oddspulse.ai",
      password: "Password123!",
    }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  assert.equal(regData.user.username, "senior_analyst");

  // 3. Login & /me verification
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "analyst@oddspulse.ai",
      password: "Password123!",
    }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.email, "analyst@oddspulse.ai");

  // 4. GET /matches calls Python service dynamically and caches on subsequent request
  const matchesFirst = await fetch(`${baseUrl}/matches`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(matchesFirst.status, 200);
  const firstPayload = await matchesFirst.json();
  assert.equal(firstPayload.total, 3);
  assert.equal(firstPayload.model_calls, 3);
  assert.equal(firstPayload.cache_hits, 0);

  const sampleMatch = firstPayload.matches[0];
  assert.equal(sampleMatch.match_id, 1);
  assert.equal(sampleMatch.teams, "Arsenal vs Manchester City");
  assert.ok(sampleMatch.odds.teamA > 1);
  assert.ok(sampleMatch.probabilities.teamA > 0);
  assert.equal(
    Math.round(
      (sampleMatch.probabilities.teamA +
        sampleMatch.probabilities.teamB +
        sampleMatch.probabilities.draw) *
        1000
    ) / 1000,
    1
  );

  // Second call should hit odds cache
  const matchesSecond = await fetch(`${baseUrl}/api/matches`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const secondPayload = await matchesSecond.json();
  assert.equal(secondPayload.cache_hits, 3);
  assert.equal(secondPayload.model_calls, 0);

  // 5. Favorites save, retrieve with live odds, and delete
  const favAddRes = await fetch(`${baseUrl}/api/favorites`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ match_id: 1 }),
  });
  assert.equal(favAddRes.status, 201);

  const favListRes = await fetch(`${baseUrl}/api/favorites`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(favListRes.status, 200);
  const favList = await favListRes.json();
  assert.equal(favList.total, 1);
  assert.equal(favList.favorites[0].match_id, 1);
  assert.ok(favList.favorites[0].odds.teamA > 1);

  // 6. AI Agent queries grounded in live odds
  const closeRes = await fetch(`${baseUrl}/agent/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query: "Give me matches with close odds." }),
  });
  assert.equal(closeRes.status, 200);
  const closeData = await closeRes.json();
  assert.match(closeData.answer, /Edmonton Oilers vs Florida Panthers/);
  assert.ok(closeData.tools_used.includes("find_closest_odds_matches"));

  const predRes = await fetch(`${baseUrl}/api/agent/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query: "Which match is most predictable?" }),
  });
  assert.equal(predRes.status, 200);
  const predData = await predRes.json();
  assert.match(predData.answer, /Paris Saint-Germain/);

  // 7. Protected dashboard overview
  const dashRes = await fetch(`${baseUrl}/api/dashboard/overview`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(dashRes.status, 200);
  const dashData = await dashRes.json();
  assert.equal(dashData.overview.total_matches, 3);
  assert.equal(dashData.overview.upcoming_matches, 3);
  assert.equal(dashData.overview.ai_predictions_generated, 3);
  assert.ok(dashData.overview.average_model_confidence > 0);
  assert.ok(dashData.overview.average_entropy > 0);
  assert.equal(dashData.overview.favorites_count, 1);
  assert.equal(dashData.overview.python_service.ok, true);

  // 8. Create a new match without hardcoded odds and verify Python computes them
  const createRes = await fetch(`${baseUrl}/api/matches`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      sport: "Football",
      league: "Serie A",
      teamA: "Napoli",
      teamB: "Roma",
      teamA_rating: 83,
      teamB_rating: 77,
      teamA_past_wins: 19,
      teamB_past_wins: 14,
      venue: "",
      start_time: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    }),
  });
  assert.equal(createRes.status, 201);
  const createData = await createRes.json();
  assert.equal(createData.match.venue, null);
  assert.ok(createData.match.probabilities.teamA > createData.match.probabilities.teamB);
  assert.ok(createData.match.odds.teamA < createData.match.odds.teamB);

  // 9. Delete favorite cleanup
  const favDelRes = await fetch(`${baseUrl}/api/favorites/1`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(favDelRes.status, 200);
});
