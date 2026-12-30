-- Sports Odds Intelligence Platform - PostgreSQL Schema
-- Stores users, teams, matches (WITHOUT hardcoded odds), odds cache, favorites, and AI agent query logs.

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'analyst',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    short_code VARCHAR(12),
    sport VARCHAR(60) NOT NULL,
    league VARCHAR(120) NOT NULL,
    rating NUMERIC(6, 2) NOT NULL CHECK (rating > 0 AND rating <= 3000),
    past_wins INTEGER NOT NULL DEFAULT 0 CHECK (past_wins >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (name, sport, league)
);

-- Matches are persisted WITHOUT odds; odds are generated dynamically by the Python AI service.
CREATE TABLE IF NOT EXISTS matches (
    id SERIAL PRIMARY KEY,
    sport VARCHAR(60) NOT NULL,
    league VARCHAR(120) NOT NULL,
    team_a_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    team_b_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    team_a VARCHAR(120) NOT NULL,
    team_b VARCHAR(120) NOT NULL,
    team_a_rating NUMERIC(6, 2) NOT NULL CHECK (team_a_rating > 0 AND team_a_rating <= 3000),
    team_b_rating NUMERIC(6, 2) NOT NULL CHECK (team_b_rating > 0 AND team_b_rating <= 3000),
    team_a_past_wins INTEGER NOT NULL DEFAULT 0 CHECK (team_a_past_wins >= 0),
    team_b_past_wins INTEGER NOT NULL DEFAULT 0 CHECK (team_b_past_wins >= 0),
    venue VARCHAR(160),
    status VARCHAR(32) NOT NULL DEFAULT 'upcoming',
    start_time TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_different_teams CHECK (team_a <> team_b)
);

-- Caches dynamically computed odds from the Python AI service to reduce repeated model calls.
CREATE TABLE IF NOT EXISTS odds_cache (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL UNIQUE REFERENCES matches(id) ON DELETE CASCADE,
    team_a_win_prob NUMERIC(6, 4) NOT NULL,
    team_b_win_prob NUMERIC(6, 4) NOT NULL,
    draw_prob NUMERIC(6, 4) NOT NULL,
    odds_team_a NUMERIC(8, 2) NOT NULL,
    odds_team_b NUMERIC(8, 2) NOT NULL,
    odds_draw NUMERIC(8, 2) NOT NULL,
    model_version VARCHAR(64) NOT NULL DEFAULT 'davidson-logistic-v1',
    input_hash VARCHAR(64) NOT NULL,
    calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, match_id)
);

CREATE TABLE IF NOT EXISTS agent_queries (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    query TEXT NOT NULL,
    answer TEXT NOT NULL,
    intent VARCHAR(64),
    tools_used JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_matches_start_time ON matches (start_time);
CREATE INDEX IF NOT EXISTS idx_matches_sport ON matches (sport);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites (user_id);
CREATE INDEX IF NOT EXISTS idx_odds_cache_expires ON odds_cache (expires_at);
CREATE INDEX IF NOT EXISTS idx_agent_queries_user ON agent_queries (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires ON password_reset_tokens (expires_at);
