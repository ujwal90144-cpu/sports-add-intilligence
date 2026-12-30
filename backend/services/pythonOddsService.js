const axios = require("axios");
const config = require("../config/env");
const { AppError } = require("../utils/errors");

const pythonClient = axios.create({
  baseURL: config.pythonServiceUrl,
  timeout: 15000,
  proxy: false,
  headers: {
    "Content-Type": "application/json",
  },
});

function buildPythonPayload(match) {
  return {
    match_id: match.id,
    teamA: match.team_a,
    teamB: match.team_b,
    teamA_rating: Number(match.team_a_rating),
    teamB_rating: Number(match.team_b_rating),
    teamA_past_wins:
      match.team_a_past_wins !== null && match.team_a_past_wins !== undefined
        ? Number(match.team_a_past_wins)
        : null,
    teamB_past_wins:
      match.team_b_past_wins !== null && match.team_b_past_wins !== undefined
        ? Number(match.team_b_past_wins)
        : null,
    sport: match.sport || null,
  };
}

async function fetchOddsForMatch(match) {
  try {
    const payload = buildPythonPayload(match);
    const response = await pythonClient.post("/generate-odds", payload);
    return {
      match_id: match.id,
      ...response.data,
    };
  } catch (error) {
    const detail = error.response?.data?.detail || error.message;
    throw new AppError(
      `Python AI odds service unavailable: ${detail}`,
      503,
      "PYTHON_SERVICE_UNAVAILABLE"
    );
  }
}

async function fetchOddsForMatches(matches) {
  if (!matches || matches.length === 0) {
    return new Map();
  }

  const oddsByMatchId = new Map();

  if (config.useBatchOdds && matches.length > 1) {
    try {
      const response = await pythonClient.post("/generate-odds/batch", {
        matches: matches.map(buildPythonPayload),
      });
      const results = response.data?.results || [];
      for (const item of results) {
        oddsByMatchId.set(item.match_id, {
          teamA_win_prob: item.teamA_win_prob,
          teamB_win_prob: item.teamB_win_prob,
          draw_prob: item.draw_prob,
          odds: item.odds,
          model_version: response.data?.model_version || "davidson-logistic-v1",
        });
      }
      return oddsByMatchId;
    } catch (batchError) {
      // Fall back to individual /generate-odds requests if batch endpoint isn't reachable
      if (batchError.response?.status && batchError.response.status !== 404) {
        const detail = batchError.response?.data?.detail || batchError.message;
        throw new AppError(
          `Python AI odds service error: ${detail}`,
          503,
          "PYTHON_SERVICE_UNAVAILABLE"
        );
      }
    }
  }

  const settled = await Promise.all(
    matches.map(async (match) => {
      const data = await fetchOddsForMatch(match);
      return { matchId: match.id, data };
    })
  );

  for (const entry of settled) {
    oddsByMatchId.set(entry.matchId, {
      teamA_win_prob: entry.data.teamA_win_prob,
      teamB_win_prob: entry.data.teamB_win_prob,
      draw_prob: entry.data.draw_prob,
      odds: entry.data.odds,
      model_version: "davidson-logistic-v1",
    });
  }

  return oddsByMatchId;
}

async function checkPythonHealth() {
  try {
    const response = await pythonClient.get("/health", { timeout: 2500 });
    return {
      ok: response.data?.status === "ok",
      details: response.data,
    };
  } catch (error) {
    return {
      ok: false,
      error: error.message,
    };
  }
}

module.exports = {
  fetchOddsForMatch,
  fetchOddsForMatches,
  checkPythonHealth,
};
