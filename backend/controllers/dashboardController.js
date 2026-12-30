const matchOddsService = require("../services/matchOddsService");
const favoriteModel = require("../models/favoriteModel");
const pythonOddsService = require("../services/pythonOddsService");

function calcEntropy(probs) {
  return probs.reduce((acc, p) => {
    const clamped = Math.max(Number(p), 1e-9);
    return acc - clamped * Math.log2(clamped);
  }, 0);
}

async function getDashboardOverview(req, res, next) {
  try {
    const [{ matches, cache_hits, model_calls }, favoriteIds, pythonHealth] =
      await Promise.all([
        matchOddsService.getMatchesWithOdds({}, { userId: req.user.id }),
        favoriteModel.getFavoriteMatchIdsByUser(req.user.id),
        pythonOddsService.checkPythonHealth(),
      ]);

    const sportsBreakdown = {};
    const leagueBreakdown = {};
    let upcomingMatches = 0;
    let totalMaxConfidence = 0;
    let totalEntropy = 0;
    let closestMatch = null;
    let smallestGap = Infinity;
    let strongestFavoriteMatch = null;
    let highestWinProb = -1;

    for (const match of matches) {
      sportsBreakdown[match.sport] = (sportsBreakdown[match.sport] || 0) + 1;
      leagueBreakdown[match.league] = (leagueBreakdown[match.league] || 0) + 1;

      if ((match.status || "upcoming").toLowerCase() === "upcoming") {
        upcomingMatches += 1;
      }

      const maxWin = Math.max(
        Number(match.probabilities.teamA),
        Number(match.probabilities.teamB)
      );
      totalMaxConfidence += maxWin;
      totalEntropy += calcEntropy([
        match.probabilities.teamA,
        match.probabilities.teamB,
        match.probabilities.draw,
      ]);

      const gap = Math.abs(match.probabilities.teamA - match.probabilities.teamB);
      if (gap < smallestGap) {
        smallestGap = gap;
        closestMatch = match;
      }
      if (maxWin > highestWinProb) {
        highestWinProb = maxWin;
        strongestFavoriteMatch = match;
      }
    }

    const avgConfidence =
      matches.length > 0 ? Number(((totalMaxConfidence / matches.length) * 100).toFixed(1)) : 0;
    const avgEntropy =
      matches.length > 0 ? Number((totalEntropy / matches.length).toFixed(2)) : 0;

    return res.status(200).json({
      overview: {
        total_matches: matches.length,
        upcoming_matches: upcomingMatches,
        ai_predictions_generated: matches.length,
        average_model_confidence: avgConfidence,
        average_entropy: avgEntropy,
        favorites_count: favoriteIds.size,
        cache_hits,
        model_calls,
        sports_breakdown: sportsBreakdown,
        league_breakdown: leagueBreakdown,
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
