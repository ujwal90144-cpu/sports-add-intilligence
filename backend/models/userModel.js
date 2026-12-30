const db = require("../config/db");

async function createUser({ username, email, passwordHash, role = "analyst" }) {
  const result = await db.query(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, email, role, created_at`,
    [username, email, passwordHash, role]
  );
  return result.rows[0];
}

async function findByEmail(email) {
  const result = await db.query(
    `SELECT id, username, email, password_hash, role, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [email]
  );
  return result.rows[0] || null;
}

async function findByUsername(username) {
  const result = await db.query(
    `SELECT id, username, email, password_hash, role, created_at
     FROM users
     WHERE LOWER(username) = LOWER($1)
     LIMIT 1`,
    [username]
  );
  return result.rows[0] || null;
}

async function findByIdentifier(identifier) {
  const result = await db.query(
    `SELECT id, username, email, password_hash, role, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1) OR LOWER(username) = LOWER($1)
     LIMIT 1`,
    [identifier]
  );
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await db.query(
    `SELECT id, username, email, role, created_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

async function updatePasswordHash(userId, passwordHash) {
  const result = await db.query(
    `UPDATE users
     SET password_hash = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING id, username, email`,
    [userId, passwordHash]
  );
  return result.rows[0] || null;
}

module.exports = {
  createUser,
  findByEmail,
  findByUsername,
  findByIdentifier,
  findById,
  updatePasswordHash,
};
