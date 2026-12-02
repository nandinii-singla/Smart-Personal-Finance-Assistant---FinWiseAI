from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from fuzzy_engine import analyze_finances, daily_spending_limit
from models import FinancialAnalysis, Recommendation, User
from services.finance import financial_snapshot, normalize_month
from services.recommendations import build_recommendations

analysis_bp = Blueprint("analysis", __name__, url_prefix="/api")


@analysis_bp.post("/analyze")
@jwt_required()
def analyze():
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None:
        return jsonify(error="User account not found."), 404
    data = request.get_json(silent=True) or {}
    try:
        snapshot = financial_snapshot(user, normalize_month(data.get("month")))
    except ValueError as error:
        return jsonify(error=str(error)), 400
    ratio = snapshot["total_spent"] / user.monthly_income * 100 if user.monthly_income > 0 else (150 if snapshot["total_spent"] else 0)
    essential_burden = (
        snapshot["unpaid_essential_expenses"] / snapshot["remaining_balance"] * 100
        if snapshot["remaining_balance"] > 0 else (100 if snapshot["unpaid_essential_expenses"] > 0 else 0)
    )
    savings_pressure = (
        snapshot["remaining_savings_target"] / snapshot["remaining_balance"] * 100
        if snapshot["remaining_balance"] > 0 else (100 if snapshot["remaining_savings_target"] > 0 else 0)
    )
    result = analyze_finances(ratio, essential_burden, snapshot["days_remaining"], savings_pressure)
    daily_limit = daily_spending_limit(
        snapshot["remaining_balance"], snapshot["unpaid_essential_expenses"],
        snapshot["remaining_savings_target"], snapshot["days_remaining"], result["risk_score"],
    )
    recommendations = build_recommendations(snapshot, result, daily_limit)
    inputs = {
        "spending_ratio": round(ratio, 2),
        "essential_expense_burden": round(essential_burden, 2),
        "days_remaining": snapshot["days_remaining"],
        "savings_pressure": round(savings_pressure, 2),
        "monthly_income": user.monthly_income,
        "current_spending": round(snapshot["total_spent"], 2),
        "remaining_balance": round(snapshot["remaining_balance"], 2),
        "unpaid_essential_expenses": round(snapshot["unpaid_essential_expenses"], 2),
        "remaining_savings_target": round(snapshot["remaining_savings_target"], 2),
    }
    outputs = {
        "financial_health_score": result["health_score"],
        "spending_risk_score": result["risk_score"],
        "spending_risk_category": result["risk_category"],
        "savings_score": result["savings_score"],
        "savings_recommendation": result["savings_recommendation"],
        "daily_spending_limit": daily_limit,
        "memberships": result["memberships"],
        "activated_rules": result["activated_rules"],
        "method": result["method"],
    }
    analysis = FinancialAnalysis(user_id=user.id, inputs=inputs, outputs=outputs, recommendations=recommendations)
    db.session.add(analysis)
    db.session.flush()
    for text in recommendations:
        db.session.add(Recommendation(user_id=user.id, analysis_id=analysis.id, text=text))
    db.session.commit()
    return jsonify({
        "analysis_id": analysis.id,
        "month": snapshot["month"],
        "inputs": inputs,
        "outputs": outputs,
        "recommendations": recommendations,
    })


@analysis_bp.get("/analysis/history")
@jwt_required()
def history():
    rows = FinancialAnalysis.query.filter_by(user_id=int(get_jwt_identity())).order_by(FinancialAnalysis.created_at.desc()).limit(50).all()
    return jsonify(analyses=[
        {"id": row.id, "created_at": row.created_at.isoformat(), "inputs": row.inputs,
         "outputs": row.outputs, "recommendations": row.recommendations}
        for row in rows
    ])
