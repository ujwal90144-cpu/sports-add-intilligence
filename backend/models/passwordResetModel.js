const db = require("../config/db");

async function invalidateActiveTokensForUser(userId) {
  await db.query(
    `UPDATE password_reset_tokens
     SET used_at = NOW()
     WHERE user_id = $1 AND used_at IS NULL`,
    [userId]
  );
}

async function createResetToken({ userId, tokenHash, ttlMinutes = 15 }) {
  const result = await db.query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 minute'))
     RETURNING id, user_id, expires_at, created_at`,
    [userId, tokenHash, ttlMinutes]
  );
  return result.rows[0];
}

async function findValidTokenByHash(tokenHash) {
  const result = await db.query(
    `SELECT
       prt.id,
       prt.user_id,
       prt.expires_at,
       prt.used_at,
       u.email,
       u.username
     FROM password_reset_tokens prt
     INNER JOIN users u ON u.id = prt.user_id
     WHERE prt.token_hash = $1
       AND prt.used_at IS NULL
       AND prt.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  return result.rows[0] || null;
}

async function consumeResetToken(tokenId) {
  const result = await db.query(
    `UPDATE password_reset_tokens
     SET used_at = NOW()
     WHERE id = $1 AND used_at IS NULL
     RETURNING id`,
    [tokenId]
  );
  return result.rowCount > 0;
}

module.exports = {
  invalidateActiveTokensForUser,
  createResetToken,
  findValidTokenByHash,
  consumeResetToken,
};
