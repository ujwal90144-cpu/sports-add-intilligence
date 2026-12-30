const favoriteModel = require("../models/favoriteModel");
const matchModel = require("../models/matchModel");
const matchOddsService = require("../services/matchOddsService");
const { AppError } = require("../utils/errors");

async function getFavorites(req, res, next) {
  try {
    const favoriteRows = await favoriteModel.getFavoriteMatchesByUser(req.user.id);
    const enriched = await matchOddsService.attachOddsToMatches(favoriteRows, {
      userId: req.user.id,
    });

    const favorites = enriched.matches.map((match, idx) => ({
      ...match,
      is_favorite: true,
      favorited_at: favoriteRows[idx]?.favorited_at || null,
    }));

    return res.status(200).json({
      favorites,
      total: favorites.length,
    });
  } catch (error) {
    return next(error);
  }
}

async function addFavorite(req, res, next) {
  try {
    const rawId = req.body?.match_id ?? req.body?.matchId;
    const matchId = Number(rawId);
    if (!Number.isInteger(matchId) || matchId <= 0) {
      throw new AppError("Valid match_id is required", 400, "INVALID_MATCH_ID");
    }

    const match = await matchModel.findMatchById(matchId);
    if (!match) {
      throw new AppError(`Match ${matchId} not found`, 404, "MATCH_NOT_FOUND");
    }

    await favoriteModel.addFavorite(req.user.id, matchId);
    const enrichedMatch = await matchOddsService.getMatchByIdWithOdds(matchId, {
      userId: req.user.id,
    });

    return res.status(201).json({
      message: "Match saved to favorites",
      favorite: {
        ...enrichedMatch,
        is_favorite: true,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function removeFavorite(req, res, next) {
  try {
    const matchId = Number(req.params.matchId);
    if (!Number.isInteger(matchId) || matchId <= 0) {
      throw new AppError("Valid matchId is required", 400, "INVALID_MATCH_ID");
    }

    const removed = await favoriteModel.removeFavorite(req.user.id, matchId);
    if (!removed) {
      throw new AppError("Favorite entry not found", 404, "FAVORITE_NOT_FOUND");
    }

    return res.status(200).json({
      message: "Match removed from favorites",
      removed: true,
      match_id: matchId,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getFavorites,
  addFavorite,
  removeFavorite,
};
