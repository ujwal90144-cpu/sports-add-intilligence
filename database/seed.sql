-- Seed data for Sports Odds Intelligence Platform
-- NOTE: Matches contain ratings & historical wins only — NO hardcoded odds.

INSERT INTO teams (name, short_code, sport, league, rating, past_wins)
VALUES
    ('Arsenal', 'ARS', 'Football', 'Premier League', 87, 22),
    ('Manchester City', 'MCI', 'Football', 'Premier League', 89, 24),
    ('Liverpool', 'LIV', 'Football', 'Premier League', 85, 21),
    ('Chelsea', 'CHE', 'Football', 'Premier League', 78, 15),
    ('Real Madrid', 'RMA', 'Football', 'La Liga', 91, 25),
    ('Barcelona', 'BAR', 'Football', 'La Liga', 86, 20),
    ('Atletico Madrid', 'ATM', 'Football', 'La Liga', 81, 18),
    ('Valencia', 'VAL', 'Football', 'La Liga', 69, 10),
    ('Bayern Munich', 'BAY', 'Football', 'Champions League', 88, 22),
    ('Inter Milan', 'INT', 'Football', 'Champions League', 84, 19),
    ('Paris Saint-Germain', 'PSG', 'Football', 'Champions League', 83, 19),
    ('Club Brugge', 'BRU', 'Football', 'Champions League', 64, 9),
    ('Boston Celtics', 'BOS', 'Basketball', 'NBA', 88, 41),
    ('Denver Nuggets', 'DEN', 'Basketball', 'NBA', 85, 38),
    ('Los Angeles Lakers', 'LAL', 'Basketball', 'NBA', 79, 31),
    ('Detroit Pistons', 'DET', 'Basketball', 'NBA', 66, 17),
    ('India', 'IND', 'Cricket', 'International T20', 89, 27),
    ('Australia', 'AUS', 'Cricket', 'International T20', 86, 24),
    ('Edmonton Oilers', 'EDM', 'Ice Hockey', 'NHL', 82, 34),
    ('Florida Panthers', 'FLA', 'Ice Hockey', 'NHL', 81, 33)
ON CONFLICT (name, sport, league) DO NOTHING;

-- Insert sample matches idempotently only if matches table is empty
INSERT INTO matches (
    sport, league, team_a_id, team_b_id, team_a, team_b,
    team_a_rating, team_b_rating, team_a_past_wins, team_b_past_wins,
    venue, status, start_time
)
SELECT
    v.sport,
    v.league,
    ta.id,
    tb.id,
    v.team_a,
    v.team_b,
    v.team_a_rating,
    v.team_b_rating,
    v.team_a_past_wins,
    v.team_b_past_wins,
    v.venue,
    'upcoming',
    NOW() + v.offset_interval
FROM (
    VALUES
        ('Football', 'Premier League', 'Arsenal', 'Manchester City', 87, 89, 22, 24, 'Emirates Stadium, London', INTERVAL '4 hours'),
        ('Football', 'Premier League', 'Liverpool', 'Chelsea', 85, 78, 21, 15, 'Anfield, Liverpool', INTERVAL '7 hours'),
        ('Football', 'La Liga', 'Real Madrid', 'Barcelona', 91, 86, 25, 20, 'Santiago Bernabeu, Madrid', INTERVAL '1 day 2 hours'),
        ('Football', 'La Liga', 'Atletico Madrid', 'Valencia', 81, 69, 18, 10, 'Metropolitano, Madrid', INTERVAL '1 day 5 hours'),
        ('Football', 'Champions League', 'Bayern Munich', 'Inter Milan', 88, 84, 22, 19, 'Allianz Arena, Munich', INTERVAL '2 days 1 hour'),
        ('Football', 'Champions League', 'Paris Saint-Germain', 'Club Brugge', 83, 64, 19, 9, 'Parc des Princes, Paris', INTERVAL '2 days 4 hours'),
        ('Basketball', 'NBA', 'Boston Celtics', 'Denver Nuggets', 88, 85, 41, 38, 'TD Garden, Boston', INTERVAL '9 hours'),
        ('Basketball', 'NBA', 'Los Angeles Lakers', 'Detroit Pistons', 79, 66, 31, 17, 'Crypto.com Arena, LA', INTERVAL '12 hours'),
        ('Cricket', 'International T20', 'India', 'Australia', 89, 86, 27, 24, 'Wankhede Stadium, Mumbai', INTERVAL '1 day 8 hours'),
        ('Ice Hockey', 'NHL', 'Edmonton Oilers', 'Florida Panthers', 82, 81, 34, 33, 'Rogers Place, Edmonton', INTERVAL '15 hours')
) AS v(sport, league, team_a, team_b, team_a_rating, team_b_rating, team_a_past_wins, team_b_past_wins, venue, offset_interval)
LEFT JOIN teams ta ON ta.name = v.team_a AND ta.sport = v.sport AND ta.league = v.league
LEFT JOIN teams tb ON tb.name = v.team_b AND tb.sport = v.sport AND tb.league = v.league
WHERE NOT EXISTS (SELECT 1 FROM matches LIMIT 1);
