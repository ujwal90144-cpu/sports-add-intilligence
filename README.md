# Sports Odds Intelligence Platform

A full-stack sports analytics platform powered by **PostgreSQL**, a **Python FastAPI** probability & odds engine, a **Node.js / Express** core backend with JWT authentication and tool-calling AI assistant, and a responsive **React** analytics dashboard.

Pipeline: **Data (PostgreSQL) → Model (Python FastAPI) → API (Node.js Express) → UI (React Dashboard)**

---

## Key Features

- **Zero Hardcoded Odds**: PostgreSQL stores matches with team ratings and historical win counts only. Odds are generated dynamically via the Python mathematical model.
- **Davidson Bradley-Terry Logistic Probability Model**: Calculates calibrated 3-outcome probabilities (`teamA_win_prob`, `teamB_win_prob`, `draw_prob`) and converts them into decimal odds (`1 / probability`).
- **Batch Processing & Hash-Invalidated Caching**: Node.js batches Python model calls (`POST /generate-odds/batch`) and caches results in PostgreSQL `odds_cache` with TTL and SHA-256 input hashing.
- **JWT Authentication & Protected Routes**: User registration, login, bcrypt password hashing, bearer JWT middleware, and protected React Router pages.
- **Favorites Watchlist**: Authenticated users can save, view, and remove favorite matches enriched with live AI-generated odds.
- **Tool-Calling AI Odds Agent**: Answers natural language queries (`"Who is likely to win?"`, `"Give me matches with close odds."`, `"Which match is most predictable?"`) using live match probabilities and Shannon entropy analysis.

---

## Project Architecture

```
sports-odds-platform/
├── database/
│   ├── schema.sql            # PostgreSQL schema (users, teams, matches, odds_cache, favorites, agent_queries)
│   └── seed.sql              # Seed teams & fixtures (no static odds)
├── python-service/
│   ├── app/                  # FastAPI config and routes
│   ├── models/               # Pydantic schemas & Davidson logistic probability model
│   ├── services/             # Odds calculation service
│   ├── tests/                # Pytest test suite
│   ├── main.py               # FastAPI entrypoint (port 8000)
│   ├── requirements.txt
│   └── Dockerfile
├── backend/
│   ├── config/               # Env configuration and pg Pool + auto schema init
│   ├── controllers/          # Auth, Matches, Favorites, Agent, Dashboard controllers
│   ├── middleware/           # JWT auth & centralized error handler
│   ├── models/               # PostgreSQL data access layer
│   ├── routes/               # Express route definitions
│   ├── services/             # Python HTTP client, match-odds orchestrator, AI tool agent
│   ├── utils/                # Validators, SHA-256 cache hash, AppError
│   ├── tests/                # Node test suite
│   ├── server.js             # Express entrypoint (port 5000)
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── assets/           # Brand vector assets
│   │   ├── components/       # Sidebar, Navbar, MatchCard, OddsCard, ProbabilityBar, AIChat, etc.
│   │   ├── context/          # AuthContext
│   │   ├── hooks/            # useMatches, useFavorites
│   │   ├── pages/            # Login, Register, Dashboard, Matches, Favorites, Assistant, Profile
│   │   ├── services/         # Axios API client and service modules
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── .env.example
```

---

## Quick Start

### Option 1: Docker Compose (Recommended)

1. Copy `.env.example` to `.env` and adjust `JWT_SECRET` if needed:
   ```bash
   cp .env.example .env
   ```
2. Build and launch PostgreSQL, Python AI Service, Node.js Backend, and React Frontend:
   ```bash
   docker compose up --build
   ```
3. Access the platform:
   - **Frontend Dashboard**: http://localhost:5173
   - **Node.js Core API**: http://localhost:5000
   - **Python AI Service Docs**: http://localhost:8000/docs

---

### Option 2: Local Development Setup

#### 1. PostgreSQL Database
Create database `sports_odds_db` and run the schema + seed SQL (or let the Node.js backend run `schema.sql` and `seed.sql` automatically on startup):
```bash
psql -U postgres -c "CREATE DATABASE sports_odds_db;"
psql -U postgres -d sports_odds_db -f database/schema.sql
psql -U postgres -d sports_odds_db -f database/seed.sql
```

#### 2. Environment Variables
Copy `.env.example` to `.env` in the workspace root and configure `DATABASE_URL` and `JWT_SECRET`.

#### 3. Python AI Service (`http://localhost:8000`)
```bash
cd python-service
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

#### 4. Node.js Core API (`http://localhost:5000`)
```bash
cd backend
npm install
npm run dev
```

#### 5. React Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

---

## API Endpoint Documentation

> All Node.js endpoints are accessible under `/api/*` (and convenience aliases `/auth/*`, `/matches/*`, `/favorites/*`, `/agent/*`).

### Python AI Service (`:8000`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Service & model version status |
| `GET` | `/model-info` | Probability model parameters |
| `POST` | `/generate-odds` | Computes normalized win/draw probabilities and decimal odds |
| `POST` | `/generate-odds/batch` | Batch odds calculation for multiple matches |

#### Example `POST /generate-odds`
Request:
```json
{
  "teamA": "Team A",
  "teamB": "Team B",
  "teamA_rating": 75,
  "teamB_rating": 68
}
```
Response:
```json
{
  "teamA_win_prob": 0.5526,
  "teamB_win_prob": 0.3007,
  "draw_prob": 0.1467,
  "odds": {
    "teamA": 1.81,
    "teamB": 3.33,
    "draw": 6.82
  }
}
```

### Node.js Core API (`:5000`)

#### Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register user (`username`, `email`, `password`) and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user (`email`/`username`, `password`) and return JWT |
| `POST` | `/api/auth/forgot-password` | Public | Generate a time-limited SHA-256 hashed password reset token in PostgreSQL |
| `GET` | `/api/auth/verify-reset-token` | Public | Validate a password reset token (`?token=...`) before showing the reset form |
| `POST` | `/api/auth/reset-password` | Public | Verify token, bcrypt-hash new password, update user, and invalidate token |
| `GET` | `/api/auth/me` | JWT | Retrieve authenticated user profile |

#### Matches & Dynamic Odds
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/matches` | Optional JWT | Fetch matches from PostgreSQL, call Python AI (or valid cache), return odds & probabilities. Supports `?sport=`, `?league=`, `?search=`, `?refresh=true`. |
| `GET` | `/api/matches/:id` | Optional JWT | Fetch single match with dynamically computed odds |
| `POST` | `/api/matches` | JWT | Create a new match (without odds) and compute initial AI odds |
| `POST` | `/api/matches/:id/refresh-odds` | JWT | Invalidate cache for a match and recompute odds from Python |

#### Favorites
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/favorites` | JWT | List user's favorite matches with live odds & probabilities |
| `POST` | `/api/favorites` | JWT | Save a favorite match (`{ "match_id": 1 }`) |
| `DELETE` | `/api/favorites/:matchId` | JWT | Remove a saved match from favorites |

#### AI Odds Agent & Dashboard
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/agent/query` | Optional JWT | Query the AI Agent (`{ "query": "Give me matches with close odds." }`) |
| `GET` | `/api/agent/history` | JWT | View user's past AI assistant queries |
| `GET` | `/api/dashboard/overview` | JWT | Aggregated metrics, sports breakdown, and service health |
| `GET` | `/api/health` | Public | Combined PostgreSQL + Python AI health check |

---

## Testing

- **Python AI Service**:
  ```bash
  cd python-service && pytest
  ```
- **Node.js Backend**:
  ```bash
  cd backend && npm test
  ```
- **Frontend Production Build**:
  ```bash
  cd frontend && npm run build
  ```

# sports-add-intilligence
