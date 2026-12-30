const matchOddsService = require("../services/matchOddsService");
const { AppError } = require("../utils/errors");
const { validateCreateMatchInput } = require("../utils/validators");

async function getMatches(req, res, next) {
  try {
    const { sport, league, search, refresh } = req.query;
    const forceRefresh = refresh === "true";

    const result = await matchOddsService.getMatchesWithOdds(
      { sport, league, search },
      { userId: req.user?.id || null, forceRefresh }
    );

    return res.status(200).json({
      matches: result.matches,
      total: result.matches.length,
      cache_hits: result.cache_hits,
      model_calls: result.model_calls,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMatchById(req, res, next) {
  try {
    const matchId = Number(req.params.id);
    if (!Number.isInteger(matchId) || matchId <= 0) {
      throw new AppError("Match ID must be a positive integer", 400, "INVALID_ID");
    }

    const forceRefresh = req.query.refresh === "true";
    const match = await matchOddsService.getMatchByIdWithOdds(matchId, {
      userId: req.user?.id || null,
      forceRefresh,
    });

    return res.status(200).json(match);
  } catch (error) {
    return next(error);
  }
}

async function createMatch(req, res, next) {
  try {
    const validated = validateCreateMatchInput(req.body || {});
    const created = await matchOddsService.createMatchAndComputeOdds(
      validated,
      req.user?.id || null
    );
    return res.status(201).json({
      message: "Match created and AI odds computed dynamically",
      match: created,
    });
  } catch (error) {
    return next(error);
  }
}

async function refreshMatchOdds(req, res, next) {
  try {
    const matchId = Number(req.params.id);
    if (!Number.isInteger(matchId) || matchId <= 0) {
      throw new AppError("Match ID must be a positive integer", 400, "INVALID_ID");
    }

    const updated = await matchOddsService.refreshOddsForMatch(
      matchId,
      req.user?.id || null
    );
    return res.status(200).json({
      message: "Dynamic odds refreshed from Python AI model",
      match: updated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMatches,
  getMatchById,
  createMatch,
  refreshMatchOdds,
};
