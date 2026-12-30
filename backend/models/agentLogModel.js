const db = require("../config/db");

async function saveQueryLog({ userId = null, query, answer, intent, toolsUsed = [] }) {
  try {
    await db.query(
      `INSERT INTO agent_queries (user_id, query, answer, intent, tools_used)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [userId, query, answer, intent, JSON.stringify(toolsUsed)]
    );
  } catch (err) {
    // Logging failure should never break agent responses
    console.warn("[agent-log] Failed to persist query log:", err.message);
  }
}

async function getRecentQueriesByUser(userId, limit = 15) {
  const result = await db.query(
    `SELECT id, query, answer, intent, tools_used, created_at
     FROM agent_queries
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

module.exports = {
  saveQueryLog,
  getRecentQueriesByUser,
};
