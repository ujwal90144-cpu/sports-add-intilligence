from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_model_info():
    res = client.get("/model-info")
    assert res.status_code == 200
    assert "model_version" in res.json()


def test_generate_odds_prompt_example():
    res = client.post(
        "/generate-odds",
        json={
            "teamA": "Team A",
            "teamB": "Team B",
            "teamA_rating": 75,
            "teamB_rating": 68,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["teamA_win_prob"] > data["teamB_win_prob"]
    assert abs(data["teamA_win_prob"] - 0.55) < 0.02
    assert abs(data["teamB_win_prob"] - 0.30) < 0.02
    assert abs(data["draw_prob"] - 0.15) < 0.02
    total_prob = round(
        data["teamA_win_prob"] + data["teamB_win_prob"] + data["draw_prob"], 4
    )
    assert total_prob == 1.0
    assert data["odds"]["teamA"] < data["odds"]["teamB"]


def test_past_wins_feature_influences_odds():
    base = client.post(
        "/generate-odds",
        json={
            "teamA": "Alpha",
            "teamB": "Beta",
            "teamA_rating": 80,
            "teamB_rating": 80,
            "teamA_past_wins": 10,
            "teamB_past_wins": 10,
        },
    ).json()
    form_edge = client.post(
        "/generate-odds",
        json={
            "teamA": "Alpha",
            "teamB": "Beta",
            "teamA_rating": 80,
            "teamB_rating": 80,
            "teamA_past_wins": 25,
            "teamB_past_wins": 5,
        },
    ).json()
    assert form_edge["teamA_win_prob"] > base["teamA_win_prob"]


def test_reject_same_team_names():
    res = client.post(
        "/generate-odds",
        json={
            "teamA": "Arsenal",
            "teamB": "arsenal",
            "teamA_rating": 85,
            "teamB_rating": 80,
        },
    )
    assert res.status_code == 400


def test_generate_odds_batch():
    res = client.post(
        "/generate-odds/batch",
        json={
            "matches": [
                {
                    "match_id": 1,
                    "teamA": "Arsenal",
                    "teamB": "Chelsea",
                    "teamA_rating": 87,
                    "teamB_rating": 78,
                    "sport": "Football",
                },
                {
                    "match_id": 2,
                    "teamA": "Celtics",
                    "teamB": "Nuggets",
                    "teamA_rating": 88,
                    "teamB_rating": 85,
                    "sport": "Basketball",
                },
            ]
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["count"] == 2
    assert len(body["results"]) == 2
    assert body["results"][0]["match_id"] == 1
