const config = require("../config/env");
const matchModel = require("../models/matchModel");
const oddsCacheModel = require("../models/oddsCacheModel");
const favoriteModel = require("../models/favoriteModel");
const pythonOddsService = require("./pythonOddsService");
const { computeOddsInputHash } = require("../utils/hash");
const { AppError } = require("../utils/errors");

function formatMatchResponse(match, oddsRecord, isFavorite = false) {
  const probA = Number(oddsRecord.teamA_win_prob);
  const probB = Number(oddsRecord.teamB_win_prob);
  const probDraw = Number(oddsRecord.draw_prob);

  return {
    match_id: match.id,
    teams: `${match.team_a} vs ${match.team_b}`,
    sport: match.sport,
    league: match.league,
    teamA: match.team_a,
    teamB: match.team_b,
    teamA_rating: Number(match.team_a_rating),
    teamB_rating: Number(match.team_b_rating),
    teamA_past_wins: Number(match.team_a_past_wins || 0),
    teamB_past_wins: Number(match.team_b_past_wins || 0),
    venue: match.venue,
    status: match.status,
    start_time: match.start_time,
    odds: {
      teamA: Number(oddsRecord.odds.teamA),
      teamB: Number(oddsRecord.odds.teamB),
      draw: Number(oddsRecord.odds.draw),
    },
    probabilities: {
      teamA: probA,
      teamB: probB,
      draw: probDraw,
    },
    is_favorite: Boolean(isFavorite),
    cached: Boolean(oddsRecord.cached),
    model_version: oddsRecord.model_version || "davidson-logistic-v1",
    odds_source: "python-ai-service",
    generated_at: oddsRecord.calculated_at || new Date().toISOString(),
  };
}

async function attachOddsToMatches(matches, { userId = null, forceRefresh = false } = {}) {
  if (!matches || matches.length === 0) {
    return { matches: [], cache_hits: 0, model_calls: 0 };
  }

  const matchIds = matches.map((m) => m.id);
  const [cachedMap, favoriteSet] = await Promise.all([
    forceRefresh ? new Map() : oddsCacheModel.getValidCachedOdds(matchIds),
    userId ? favoriteModel.getFavoriteMatchIdsByUser(userId) : Promise.resolve(new Set()),
  ]);

  const resolvedOdds = new Map();
  const missingMatches = [];

  for (const match of matches) {
    const inputHash = computeOddsInputHash(match);
    const cached = cachedMap.get(match.id);

    if (!forceRefresh && cached && cached.input_hash === inputHash) {
      resolvedOdds.set(match.id, {
        teamA_win_prob: Number(cached.team_a_win_prob),
        teamB_win_prob: Number(cached.team_b_win_prob),
        draw_prob: Number(cached.draw_prob),
        odds: {
          teamA: Number(cached.odds_team_a),
          teamB: Number(cached.odds_team_b),
          draw: Number(cached.odds_draw),
        },
        model_version: cached.model_version,
        calculated_at: cached.calculated_at,
        cached: true,
      });
    } else {
      missingMatches.push({ match, inputHash });
    }
  }

  if (missingMatches.length > 0) {
    const freshOddsMap = await pythonOddsService.fetchOddsForMatches(
      missingMatches.map((entry) => entry.match)
    );

    await Promise.all(
      missingMatches.map(async ({ match, inputHash }) => {
        const fresh = freshOddsMap.get(match.id);
        if (!fresh) {
          throw new AppError(
            `Missing dynamic odds for match ${match.id}`,
            502,
            "ODDS_GENERATION_FAILED"
          );
        }

        const saved = await oddsCacheModel.upsertCachedOdds({
          matchId: match.id,
          teamAWinProb: fresh.teamA_win_prob,
          teamBWinProb: fresh.teamB_win_prob,
          drawProb: fresh.draw_prob,
          oddsTeamA: fresh.odds.teamA,
          oddsTeamB: fresh.odds.teamB,
          oddsDraw: fresh.odds.draw,
          modelVersion: fresh.model_version || "davidson-logistic-v1",
          inputHash,
          ttlSeconds: config.oddsCacheTtlSeconds,
        });

        resolvedOdds.set(match.id, {
          ...fresh,
          calculated_at: saved.calculated_at,
          cached: false,
        });
      })
    );
  }

  const enrichedMatches = matches.map((match) =>
    formatMatchResponse(
      match,
      resolvedOdds.get(match.id),
      favoriteSet.has(match.id)
    )
  );

  return {
    matches: enrichedMatches,
    cache_hits: matches.length - missingMatches.length,
    model_calls: missingMatches.length,
  };
}

async function getMatchesWithOdds(filters = {}, options = {}) {
  const matches = await matchModel.findAllMatches(filters);
  return attachOddsToMatches(matches, options);
}

async function getMatchByIdWithOdds(matchId, options = {}) {
  const match = await matchModel.findMatchById(matchId);
  if (!match) {
    throw new AppError(`Match with ID ${matchId} not found`, 404, "MATCH_NOT_FOUND");
  }
  const result = await attachOddsToMatches([match], options);
  return result.matches[0];
}

async function createMatchAndComputeOdds(matchData, userId = null) {
  const created = await matchModel.createMatch(matchData);
  const result = await attachOddsToMatches([created], { userId, forceRefresh: true });
  return result.matches[0];
}

async function refreshOddsForMatch(matchId, userId = null) {
  await oddsCacheModel.invalidateOddsCache(matchId);
  return getMatchByIdWithOdds(matchId, { userId, forceRefresh: true });
}

module.exports = {
  attachOddsToMatches,
  getMatchesWithOdds,
  getMatchByIdWithOdds,
  createMatchAndComputeOdds,
  refreshOddsForMatch,
};
