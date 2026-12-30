const db = require("../config/db");

async function getValidCachedOdds(matchIds) {
  if (!matchIds || matchIds.length === 0) {
    return new Map();
  }

  const result = await db.query(
    `SELECT
       match_id,
       team_a_win_prob,
       team_b_win_prob,
       draw_prob,
       odds_team_a,
       odds_team_b,
       odds_draw,
       model_version,
       input_hash,
       calculated_at,
       expires_at
     FROM odds_cache
     WHERE match_id = ANY($1::int[])
       AND expires_at > NOW()`,
    [matchIds]
  );

  const cacheMap = new Map();
  for (const row of result.rows) {
    cacheMap.set(row.match_id, row);
  }
  return cacheMap;
}

async function upsertCachedOdds({
  matchId,
  teamAWinProb,
  teamBWinProb,
  drawProb,
  oddsTeamA,
  oddsTeamB,
  oddsDraw,
  modelVersion,
  inputHash,
  ttlSeconds,
}) {
  const result = await db.query(
    `INSERT INTO odds_cache (
       match_id, team_a_win_prob, team_b_win_prob, draw_prob,
       odds_team_a, odds_team_b, odds_draw,
       model_version, input_hash, calculated_at, expires_at
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(),
       NOW() + ($10 * INTERVAL '1 second')
     )
     ON CONFLICT (match_id) DO UPDATE SET
       team_a_win_prob = EXCLUDED.team_a_win_prob,
       team_b_win_prob = EXCLUDED.team_b_win_prob,
       draw_prob = EXCLUDED.draw_prob,
       odds_team_a = EXCLUDED.odds_team_a,
       odds_team_b = EXCLUDED.odds_team_b,
       odds_draw = EXCLUDED.odds_draw,
       model_version = EXCLUDED.model_version,
       input_hash = EXCLUDED.input_hash,
       calculated_at = NOW(),
       expires_at = NOW() + ($10 * INTERVAL '1 second')
     RETURNING calculated_at`,
    [
      matchId,
      teamAWinProb,
      teamBWinProb,
      drawProb,
      oddsTeamA,
      oddsTeamB,
      oddsDraw,
      modelVersion,
      inputHash,
      ttlSeconds,
    ]
  );
  return result.rows[0];
}

async function invalidateOddsCache(matchId = null) {
  if (matchId) {
    await db.query("DELETE FROM odds_cache WHERE match_id = $1", [matchId]);
  } else {
    await db.query("DELETE FROM odds_cache");
  }
}

module.exports = {
  getValidCachedOdds,
  upsertCachedOdds,
  invalidateOddsCache,
};
