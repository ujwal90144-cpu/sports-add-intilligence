const matchOddsService = require("./matchOddsService");
const favoriteModel = require("../models/favoriteModel");
const agentLogModel = require("../models/agentLogModel");
const { AppError } = require("../utils/errors");

function pct(prob) {
  return `${(Number(prob) * 100).toFixed(1)}%`;
}

function shannonEntropy(probs) {
  return probs.reduce((acc, p) => {
    const clamped = Math.max(Number(p), 1e-9);
    return acc - clamped * Math.log2(clamped);
  }, 0);
}

function enrichAnalytics(match) {
  const pA = match.probabilities.teamA;
  const pB = match.probabilities.teamB;
  const pD = match.probabilities.draw;
  const favIsA = pA >= pB;
  const favoriteName = favIsA ? match.teamA : match.teamB;
  const underdogName = favIsA ? match.teamB : match.teamA;
  const favoriteProb = favIsA ? pA : pB;
  const underdogProb = favIsA ? pB : pA;
  const favoriteOdds = favIsA ? match.odds.teamA : match.odds.teamB;
  const underdogOdds = favIsA ? match.odds.teamB : match.odds.teamA;
  const probGap = Math.abs(pA - pB);
  const oddsSpread = Math.abs(match.odds.teamA - match.odds.teamB);
  const entropy = shannonEntropy([pA, pB, pD]);

  return {
    ...match,
    analytics: {
      favoriteName,
      underdogName,
      favoriteProb,
      underdogProb,
      favoriteOdds,
      underdogOdds,
      probGap,
      oddsSpread,
      entropy,
      ratingDiff: Math.abs(match.teamA_rating - match.teamB_rating),
    },
  };
}

// Tool 1: Fetch live matches & dynamically generated odds from PostgreSQL + Python AI
async function toolFetchLiveMatches({ userId = null, favoritesOnly = false } = {}) {
  const { matches } = await matchOddsService.getMatchesWithOdds({}, { userId });
  if (favoritesOnly && userId) {
    const favIds = await favoriteModel.getFavoriteMatchIdsByUser(userId);
    return matches.filter((m) => favIds.has(m.match_id)).map(enrichAnalytics);
  }
  return matches.map(enrichAnalytics);
}

// Tool 2: Find matches with the smallest probability gap / closest odds
function toolFindClosestOdds(analyzedMatches, limit = 3) {
  return [...analyzedMatches]
    .sort((a, b) => a.analytics.probGap - b.analytics.probGap)
    .slice(0, limit);
}

// Tool 3: Find most predictable matches (lowest Shannon entropy across 3 outcomes)
function toolFindMostPredictable(analyzedMatches, limit = 3) {
  return [...analyzedMatches]
    .sort((a, b) => a.analytics.entropy - b.analytics.entropy)
    .slice(0, limit);
}

// Tool 3b: Find highest single-team win probability favorites
function toolFindHighestWinFavorites(analyzedMatches, limit = 3) {
  return [...analyzedMatches]
    .sort((a, b) => b.analytics.favoriteProb - a.analytics.favoriteProb)
    .slice(0, limit);
}

// Tool 4: Find highest draw likelihood matches
function toolFindDrawCandidates(analyzedMatches, limit = 3) {
  return [...analyzedMatches]
    .sort((a, b) => b.probabilities.draw - a.probabilities.draw)
    .slice(0, limit);
}

// Tool 5: Match query against specific teams, leagues, or sports
function toolFindMatchingFixtures(analyzedMatches, normalizedQuery) {
  return analyzedMatches.filter((m) => {
    const fields = [m.teamA, m.teamB, m.league, m.sport];
    return fields.some((val) => normalizedQuery.includes(val.toLowerCase()));
  });
}

function formatMatchBrief(item) {
  const a = item.analytics;
  return `${item.teams} (${item.league}): ${a.favoriteName} ${pct(
    a.favoriteProb
  )} (${a.favoriteOdds} odds) vs ${a.underdogName} ${pct(
    a.underdogProb
  )} (${a.underdogOdds} odds), Draw ${pct(item.probabilities.draw)} (${
    item.odds.draw
  } odds)`;
}

function detectIntent(q) {
  if (/(closest|close|tight|even|toss[- ]?up|balanced|50\/50|competitive)/i.test(q)) {
    return "closest_odds";
  }
  if (/(predictable|certain|safest|sure|lock|confident|biggest favorite|strongest favorite|dominant)/i.test(q)) {
    return "most_predictable";
  }
  if (/(draw|tie|stalemate)/i.test(q)) {
    return "draw_candidates";
  }
  if (/(underdog|upset|longshot|high odds|value bet)/i.test(q)) {
    return "underdogs";
  }
  if (/(favorite|saved|watchlist|my matches)/i.test(q)) {
    return "user_favorites";
  }
  if (/(who.*win|likely to win|winner|favor|predict|odds for)/i.test(q)) {
    return "likely_winner";
  }
  return "general_analysis";
}

async function runAgentQuery({ query, userId = null }) {
  if (!query || typeof query !== "string" || !query.trim()) {
    throw new AppError("Query text is required for AI agent analysis", 400, "VALIDATION_ERROR");
  }

  const trimmedQuery = query.trim();
  const normalized = trimmedQuery.toLowerCase();
  const toolsUsed = ["fetch_live_matches_with_odds"];
  let intent = detectIntent(normalized);

  const allAnalyzed = await toolFetchLiveMatches({ userId, favoritesOnly: false });
  if (allAnalyzed.length === 0) {
    return {
      answer: "There are currently no matches stored in PostgreSQL to analyze.",
      intent,
      tools_used: toolsUsed,
      referenced_matches: [],
      generated_at: new Date().toISOString(),
    };
  }

  // Check if the user asked about a specific team, league, or sport first
  toolsUsed.push("lookup_specific_team_or_match");
  const specificMatches = toolFindMatchingFixtures(allAnalyzed, normalized);

  let answer = "";
  let referenced = [];

  if (intent === "user_favorites" && userId) {
    toolsUsed.push("fetch_user_favorites");
    const favMatches = allAnalyzed.filter((m) => m.is_favorite);
    if (favMatches.length === 0) {
      answer =
        "You haven't saved any favorite matches yet. Star any fixture on the Matches page and I can analyze your personalized watchlist.";
      referenced = allAnalyzed.slice(0, 3);
    } else {
      const topFav = toolFindMostPredictable(favMatches, favMatches.length);
      referenced = topFav;
      answer = `You have ${favMatches.length} saved match(es). ${topFav
        .map((m) => formatMatchBrief(m))
        .join(" | ")}`;
    }
  } else if (specificMatches.length > 0 && intent !== "closest_odds" && intent !== "most_predictable") {
    referenced = specificMatches.slice(0, 4);
    if (specificMatches.length === 1) {
      const m = specificMatches[0];
      const a = m.analytics;
      const diff = (a.favoriteProb - a.underdogProb) * 100;
      const edgeDescription =
        diff < 8
          ? "This is projected to be a tightly contested matchup."
          : `${a.favoriteName} enters as the clear favorite supported by a rating of ${
              a.favoriteName === m.teamA ? m.teamA_rating : m.teamB_rating
            } vs ${
              a.underdogName === m.teamA ? m.teamA_rating : m.teamB_rating
            }.`;
      answer = `${a.favoriteName} has the higher win probability at ${pct(
        a.favoriteProb
      )} (decimal odds ${a.favoriteOdds}), compared to ${a.underdogName} at ${pct(
        a.underdogProb
      )} (${a.underdogOdds} odds) and a ${pct(m.probabilities.draw)} draw chance (${
        m.odds.draw
      } odds). ${edgeDescription}`;
    } else {
      const topSpecific = toolFindMostPredictable(specificMatches, 3);
      answer = `Analyzing ${specificMatches.length} matching fixture(s): ${topSpecific
        .map((m) => formatMatchBrief(m))
        .join(" | ")}`;
    }
  } else if (intent === "closest_odds") {
    toolsUsed.push("find_closest_odds_matches");
    const pool = specificMatches.length > 0 ? specificMatches : allAnalyzed;
    const closest = toolFindClosestOdds(pool, 3);
    referenced = closest;
    const lead = closest[0];
    answer = `The closest matchup right now is ${lead.teams} (${lead.league}), with only a ${(
      lead.analytics.probGap * 100
    ).toFixed(1)}% probability gap: ${lead.teamA} at ${pct(
      lead.probabilities.teamA
    )} (${lead.odds.teamA}) vs ${lead.teamB} at ${pct(
      lead.probabilities.teamB
    )} (${lead.odds.teamB}), Draw ${pct(lead.probabilities.draw)}. Other tight fixtures: ${closest
      .slice(1)
      .map(
        (m) =>
          `${m.teams} (${m.odds.teamA} vs ${m.odds.teamB}, ${(
            m.analytics.probGap * 100
          ).toFixed(1)}% gap)`
      )
      .join("; ")}.`;
  } else if (intent === "most_predictable") {
    toolsUsed.push("find_most_predictable_matches");
    const pool = specificMatches.length > 0 ? specificMatches : allAnalyzed;
    const predictable = toolFindMostPredictable(pool, 3);
    referenced = predictable;
    const top = predictable[0];
    answer = `The most predictable match (lowest 3-way uncertainty at ${top.analytics.entropy.toFixed(
      2
    )} bits of entropy) is ${top.teams} (${top.league}), where ${
      top.analytics.favoriteName
    } carries a ${pct(top.analytics.favoriteProb)} win probability (${
      top.analytics.favoriteOdds
    } decimal odds) vs ${top.analytics.underdogName} at ${pct(
      top.analytics.underdogProb
    )} (${top.analytics.underdogOdds}), driven by a ${
      top.analytics.ratingDiff
    }-point rating edge. Next most predictable: ${predictable
      .slice(1)
      .map(
        (m) =>
          `${m.teams} (${m.analytics.favoriteName} ${pct(
            m.analytics.favoriteProb
          )}, ${m.analytics.entropy.toFixed(2)} bits)`
      )
      .join("; ")}.`;
  } else if (intent === "draw_candidates") {
    toolsUsed.push("find_draw_candidates");
    const draws = toolFindDrawCandidates(allAnalyzed, 3);
    referenced = draws;
    const top = draws[0];
    answer = `${top.teams} (${top.league}) carries the highest draw probability at ${pct(
      top.probabilities.draw
    )} (${top.odds.draw} odds), followed by ${draws
      .slice(1)
      .map((m) => `${m.teams} (${pct(m.probabilities.draw)}, ${m.odds.draw} odds)`)
      .join(" and ")}.`;
  } else if (intent === "underdogs") {
    toolsUsed.push("find_underdogs_and_upset_value");
    const rankedByOdds = [...allAnalyzed]
      .sort((a, b) => b.analytics.underdogOdds - a.analytics.underdogOdds)
      .slice(0, 3);
    referenced = rankedByOdds;
    const biggest = rankedByOdds[0];
    answer = `Longest underdog price is ${biggest.analytics.underdogName} against ${
      biggest.analytics.favoriteName
    } at ${biggest.analytics.underdogOdds} decimal odds (${pct(
      biggest.analytics.underdogProb
    )} implied win probability). For more realistic upset value among closer matches, consider ${
      toolFindClosestOdds(allAnalyzed, 1)[0].teams
    }.`;
  } else if (intent === "likely_winner") {
    toolsUsed.push("find_highest_win_favorites");
    const topFavorites = toolFindHighestWinFavorites(allAnalyzed, 3);
    referenced = topFavorites;
    const leader = topFavorites[0];
    answer = `Across current fixtures, ${leader.analytics.favoriteName} has the highest win probability at ${pct(
      leader.analytics.favoriteProb
    )} (${leader.analytics.favoriteOdds} odds) against ${
      leader.analytics.underdogName
    } (${pct(leader.analytics.underdogProb)}, ${leader.analytics.underdogOdds} odds). Other strong favorites include ${topFavorites
      .slice(1)
      .map(
        (m) =>
          `${m.analytics.favoriteName} in ${m.teams} (${pct(
            m.analytics.favoriteProb
          )}, ${m.analytics.favoriteOdds} odds)`
      )
      .join(" and ")}.`;
  } else {
    toolsUsed.push("find_highest_win_favorites", "find_closest_odds_matches");
    const topFavs = toolFindHighestWinFavorites(allAnalyzed, 2);
    const closest = toolFindClosestOdds(allAnalyzed, 2);
    referenced = [topFavs[0], closest[0]];
    answer = `Live board covers ${allAnalyzed.length} matches with AI-generated odds. Strongest favorite: ${
      topFavs[0].analytics.favoriteName
    } in ${topFavs[0].teams} at ${pct(
      topFavs[0].analytics.favoriteProb
    )} (${topFavs[0].analytics.favoriteOdds} odds). Tightest matchup: ${
      closest[0].teams
    } (${closest[0].teamA} ${pct(closest[0].probabilities.teamA)} vs ${
      closest[0].teamB
    } ${pct(closest[0].probabilities.teamB)}). Ask about a specific team, close odds, or predictability for deeper breakdowns.`;
  }

  await agentLogModel.saveQueryLog({
    userId,
    query: trimmedQuery,
    answer,
    intent,
    toolsUsed,
  });

  return {
    answer,
    intent,
    tools_used: toolsUsed,
    referenced_matches: referenced.map((m) => ({
      match_id: m.match_id,
      teams: m.teams,
      sport: m.sport,
      league: m.league,
      odds: m.odds,
      probabilities: m.probabilities,
    })),
    generated_at: new Date().toISOString(),
  };
}

module.exports = {
  runAgentQuery,
};
