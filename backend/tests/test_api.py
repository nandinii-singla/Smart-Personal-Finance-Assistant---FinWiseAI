from datetime import date

import pytest

from app import create_app
from extensions import db


@pytest.fixture()
def client():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite://",
        "JWT_SECRET_KEY": "test-signing-key-that-is-at-least-thirty-two-bytes",
    })
    with app.test_client() as test_client:
        yield test_client
    with app.app_context():
        db.session.remove()
        db.drop_all()


def register(client, email):
    response = client.post("/api/auth/register", json={
        "name": "FinWise User",
        "email": email,
        "password": "secure-pass-123",
    })
    assert response.status_code == 201, response.json
    return response.json["access_token"]


def test_financial_records_are_isolated_between_users(client):
    first_token = register(client, "first@example.com")
    second_token = register(client, "second@example.com")

    response = client.post(
        "/api/expenses",
        headers={"Authorization": f"Bearer {first_token}"},
        json={"amount": 42, "category": "Food", "date": date.today().isoformat(), "description": "Lunch"},
    )
    assert response.status_code == 201, response.json
    expense_id = response.json["transaction"]["id"]

    second_headers = {"Authorization": f"Bearer {second_token}"}
    assert client.get("/api/expenses", headers=second_headers).json["expenses"] == []
    assert client.delete(f"/api/expenses/{expense_id}", headers=second_headers).status_code == 404
    assert client.post("/api/expenses", headers=second_headers, json=[]).status_code == 400


def test_analysis_api_returns_persistable_fuzzy_explanation(client):
    token = register(client, "analysis@example.com")
    headers = {"Authorization": f"Bearer {token}"}
    assert client.put("/api/auth/profile", headers=headers, json={"monthly_income": 1000}).status_code == 200
    expense_response = client.post(
        "/api/expenses",
        headers=headers,
        json={"amount": 150, "category": "Food", "date": date.today().isoformat(), "description": "Groceries"},
    )
    assert expense_response.status_code == 201, expense_response.json

    response = client.post("/api/analyze", headers=headers, json={})

    assert response.status_code == 200
    result = response.json
    assert result["outputs"]["method"].startswith("Mamdani fuzzy inference")
    assert result["outputs"]["activated_rules"]
    assert result["inputs"]["spending_ratio"] == 15
    dashboard = client.get("/api/dashboard", headers=headers).json
    assert 0 <= dashboard["financial_health_score"] <= 100
    assert dashboard["spending_risk"]["category"] in {"Low", "Moderate", "High", "Critical"}
    assert dashboard["insights"]
    assert client.get("/api/analysis/history", headers=headers).json["analyses"][0]["id"] == result["analysis_id"]

    client.put("/api/auth/profile", headers=headers, json={"monthly_income": 100})
    over_budget = client.post("/api/analyze", headers=headers, json={})
    assert any("higher than your monthly allowance" in text for text in over_budget.json["recommendations"])
