const db = require("../config/db");

async function getFavoriteMatchesByUser(userId) {
  const result = await db.query(
    `SELECT
       m.id,
       m.sport,
       m.league,
       m.team_a,
       m.team_b,
       m.team_a_rating,
       m.team_b_rating,
       m.team_a_past_wins,
       m.team_b_past_wins,
       m.venue,
       m.status,
       m.start_time,
       f.created_at AS favorited_at
     FROM favorites f
     INNER JOIN matches m ON m.id = f.match_id
     WHERE f.user_id = $1
     ORDER BY m.start_time ASC, m.id ASC`,
    [userId]
  );
  return result.rows;
}

async function getFavoriteMatchIdsByUser(userId) {
  const result = await db.query(
    `SELECT match_id FROM favorites WHERE user_id = $1`,
    [userId]
  );
  return new Set(result.rows.map((row) => row.match_id));
}

async function addFavorite(userId, matchId) {
  const result = await db.query(
    `INSERT INTO favorites (user_id, match_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, match_id) DO NOTHING
     RETURNING id, user_id, match_id, created_at`,
    [userId, matchId]
  );
  return result.rows[0] || { user_id: userId, match_id: matchId, already_saved: true };
}

async function removeFavorite(userId, matchId) {
  const result = await db.query(
    `DELETE FROM favorites
     WHERE user_id = $1 AND match_id = $2
     RETURNING id`,
    [userId, matchId]
  );
  return result.rowCount > 0;
}

module.exports = {
  getFavoriteMatchesByUser,
  getFavoriteMatchIdsByUser,
  addFavorite,
  removeFavorite,
};
