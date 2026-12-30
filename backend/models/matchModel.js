const db = require("../config/db");

async function findAllMatches({ sport, league, search } = {}) {
  const conditions = [];
  const params = [];

  if (sport && sport.toLowerCase() !== "all") {
    params.push(sport);
    conditions.push(`LOWER(m.sport) = LOWER($${params.length})`);
  }

  if (league && league.toLowerCase() !== "all") {
    params.push(league);
    conditions.push(`LOWER(m.league) = LOWER($${params.length})`);
  }

  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(m.team_a ILIKE $${idx} OR m.team_b ILIKE $${idx} OR m.league ILIKE $${idx} OR m.sport ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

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
       m.created_at
     FROM matches m
     ${whereClause}
     ORDER BY m.start_time ASC, m.id ASC`,
    params
  );

  return result.rows;
}

async function findMatchById(id) {
  const result = await db.query(
    `SELECT
       id, sport, league, team_a, team_b,
       team_a_rating, team_b_rating, team_a_past_wins, team_b_past_wins,
       venue, status, start_time, created_at
     FROM matches
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

async function upsertTeam({ name, sport, league, rating, pastWins }) {
  const result = await db.query(
    `INSERT INTO teams (name, sport, league, rating, past_wins)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (name, sport, league)
     DO UPDATE SET rating = EXCLUDED.rating, past_wins = EXCLUDED.past_wins
     RETURNING id`,
    [name, sport, league, rating, pastWins]
  );
  return result.rows[0].id;
}

async function createMatch(data) {
  const teamAId = await upsertTeam({
    name: data.teamA,
    sport: data.sport,
    league: data.league,
    rating: data.teamA_rating,
    pastWins: data.teamA_past_wins,
  });

  const teamBId = await upsertTeam({
    name: data.teamB,
    sport: data.sport,
    league: data.league,
    rating: data.teamB_rating,
    pastWins: data.teamB_past_wins,
  });

  // Note: matches table intentionally stores NO odds — Python AI generates them dynamically.
  const result = await db.query(
    `INSERT INTO matches (
       sport, league, team_a_id, team_b_id,
       team_a, team_b, team_a_rating, team_b_rating,
       team_a_past_wins, team_b_past_wins, venue, status, start_time
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'upcoming', $12)
     RETURNING
       id, sport, league, team_a, team_b,
       team_a_rating, team_b_rating, team_a_past_wins, team_b_past_wins,
       venue, status, start_time, created_at`,
    [
      data.sport,
      data.league,
      teamAId,
      teamBId,
      data.teamA,
      data.teamB,
      data.teamA_rating,
      data.teamB_rating,
      data.teamA_past_wins,
      data.teamB_past_wins,
      data.venue,
      data.start_time,
    ]
  );

  return result.rows[0];
}

module.exports = {
  findAllMatches,
  findMatchById,
  createMatch,
};
