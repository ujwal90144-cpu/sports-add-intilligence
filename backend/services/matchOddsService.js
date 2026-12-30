const config = require("../config/env");
const matchModel = require("../models/matchModel");
const oddsCacheModel = require("../models/oddsCacheModel");
const favoriteModel = require("../models/favoriteModel");
const pythonOddsService = require("./pythonOddsService");
const { computeOddsInputHash } = require("../utils/hash");
const { AppError } = require("../utils/errors");

function buildPredictionExplanation({
  match,
  probA,
  probB,
  probDraw,
  ratingA,
  ratingB,
  pastWinsA,
  pastWinsB,
  generatedAt,
}) {
  const favIsA = probA >= probB;
  const favName = favIsA ? match.team_a : match.team_b;
  const underdogName = favIsA ? match.team_b : match.team_a;
  const favProbPct = Number((Math.max(probA, probB) * 100).toFixed(1));
  const underdogProbPct = Number((Math.min(probA, probB) * 100).toFixed(1));
  const drawProbPct = Number((probDraw * 100).toFixed(1));
  const ratingDiff = Number(Math.abs(ratingA - ratingB).toFixed(1));
  const ratingLeader =
    ratingA === ratingB
      ? "Even"
      : ratingA > ratingB
      ? match.team_a
      : match.team_b;

  const factorsUsed = [
    `Team ratings (${match.team_a}: ${ratingA} vs ${match.team_b}: ${ratingB})`,
    `${match.sport} draw calibration (Davidson Logistic model)`,
  ];

  const hasHistory = pastWinsA !== null && pastWinsB !== null;
  if (hasHistory) {
    factorsUsed.push(
      `Historical win counts (${match.team_a}: ${pastWinsA}W vs ${match.team_b}: ${pastWinsB}W)`
    );
  }

  let summary;
  if (Math.abs(probA - probB) < 0.05) {
    summary = `This fixture is closely balanced: ${favName} holds a slight ${favProbPct}% projected win chance versus ${underdogName} at ${underdogProbPct}% (${drawProbPct}% draw), reflecting only a ${ratingDiff}-point rating gap.`;
  } else {
    summary = `${favName} is projected as the statistical favorite at ${favProbPct}% (vs ${underdogName} ${underdogProbPct}%, draw ${drawProbPct}%), driven primarily by a ${ratingDiff}-point rating advantage${
      hasHistory ? " alongside historical win performance" : ""
    }.`;
  }

  return {
    projected_winner: favName,
    favorite_probability_pct: favProbPct,
    rating_comparison: {
      teamA_rating: ratingA,
      teamB_rating: ratingB,
      difference: ratingDiff,
      leader: ratingLeader,
    },
    factors_used: factorsUsed,
    summary,
    disclaimer:
      "Model predictions are statistical estimates from team ratings and available history, not guaranteed outcomes.",
    generated_at: generatedAt,
  };
}

function formatMatchResponse(match, oddsRecord, isFavorite = false) {
  const probA = Number(oddsRecord.teamA_win_prob);
  const probB = Number(oddsRecord.teamB_win_prob);
  const probDraw = Number(oddsRecord.draw_prob);
  const ratingA = Number(match.team_a_rating);
  const ratingB = Number(match.team_b_rating);
  const pastWinsA =
    match.team_a_past_wins !== null && match.team_a_past_wins !== undefined
      ? Number(match.team_a_past_wins)
      : null;
  const pastWinsB =
    match.team_b_past_wins !== null && match.team_b_past_wins !== undefined
      ? Number(match.team_b_past_wins)
      : null;
  const generatedAt = oddsRecord.calculated_at || new Date().toISOString();

  return {
    match_id: match.id,
    teams: `${match.team_a} vs ${match.team_b}`,
    sport: match.sport,
    league: match.league,
    teamA: match.team_a,
    teamB: match.team_b,
    teamA_rating: ratingA,
    teamB_rating: ratingB,
    teamA_past_wins: pastWinsA,
    teamB_past_wins: pastWinsB,
    venue: match.venue || null,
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
    ai_explanation: buildPredictionExplanation({
      match,
      probA,
      probB,
      probDraw,
      ratingA,
      ratingB,
      pastWinsA,
      pastWinsB,
      generatedAt,
    }),
    is_favorite: Boolean(isFavorite),
    cached: Boolean(oddsRecord.cached),
    model_version: oddsRecord.model_version || "davidson-logistic-v1",
    odds_source: "python-ai-service",
    generated_at: generatedAt,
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
