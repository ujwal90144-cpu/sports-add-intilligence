const crypto = require("crypto");

/**
 * Computes a deterministic hash of match attributes affecting model output.
 * Changing a team's rating or past wins automatically invalidates cached odds.
 */
function computeOddsInputHash(match) {
  const payload = JSON.stringify({
    team_a: match.team_a,
    team_b: match.team_b,
    team_a_rating: Number(match.team_a_rating),
    team_b_rating: Number(match.team_b_rating),
    team_a_past_wins: Number(match.team_a_past_wins || 0),
    team_b_past_wins: Number(match.team_b_past_wins || 0),
    sport: match.sport,
  });

  return crypto.createHash("sha256").update(payload).digest("hex");
}

module.exports = { computeOddsInputHash };
