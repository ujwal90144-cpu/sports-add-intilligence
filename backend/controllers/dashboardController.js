const matchOddsService = require("../services/matchOddsService");
const favoriteModel = require("../models/favoriteModel");
const pythonOddsService = require("../services/pythonOddsService");

async function getDashboardOverview(req, res, next) {
  try {
    const [{ matches, cache_hits, model_calls }, favoriteIds, pythonHealth] =
      await Promise.all([
        matchOddsService.getMatchesWithOdds({}, { userId: req.user.id }),
        favoriteModel.getFavoriteMatchIdsByUser(req.user.id),
        pythonOddsService.checkPythonHealth(),
      ]);

    const sportsBreakdown = {};
    let closestMatch = null;
    let smallestGap = Infinity;
    let strongestFavoriteMatch = null;
    let highestWinProb = -1;

    for (const match of matches) {
      sportsBreakdown[match.sport] = (sportsBreakdown[match.sport] || 0) + 1;
      const gap = Math.abs(match.probabilities.teamA - match.probabilities.teamB);
      if (gap < smallestGap) {
        smallestGap = gap;
        closestMatch = match;
      }
      const maxWin = Math.max(match.probabilities.teamA, match.probabilities.teamB);
      if (maxWin > highestWinProb) {
        highestWinProb = maxWin;
        strongestFavoriteMatch = match;
      }
    }

    return res.status(200).json({
      overview: {
        total_matches: matches.length,
        favorites_count: favoriteIds.size,
        cache_hits,
        model_calls,
        sports_breakdown: sportsBreakdown,
        closest_match: closestMatch,
        most_predictable_match: strongestFavoriteMatch,
        python_service: pythonHealth,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDashboardOverview,
};
