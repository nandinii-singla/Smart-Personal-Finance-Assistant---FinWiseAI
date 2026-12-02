from datetime import date
import math

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from sqlalchemy import func

from extensions import db
from fuzzy_engine import analyze_finances, daily_spending_limit
from models import Budget, Category, SavingsGoal, Transaction, User
from services.finance import current_month, financial_snapshot, month_bounds, normalize_month
from services.recommendations import build_recommendations

finance_bp = Blueprint("finance", __name__, url_prefix="/api")


def _user():
    return db.session.get(User, int(get_jwt_identity()))


def _amount(data, key, required=True):
    if key not in data and not required:
        return None
    try:
        value = float(data.get(key))
    except (TypeError, ValueError):
        raise ValueError(f"{key.replace('_', ' ').capitalize()} must be a non-negative number.")
    if not math.isfinite(value) or value < 0:
        raise ValueError(f"{key.replace('_', ' ').capitalize()} must be a non-negative number.")
    return value


def _date(value, key, required=True):
    if not value and not required:
        return None
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValueError(f"{key} must be a valid ISO date (YYYY-MM-DD).")


def _category(name):
    category = Category.query.filter(func.lower(Category.name) == str(name).strip().lower()).first()
    if category is None:
        raise ValueError("Choose one of the supported expense categories.")
    return category


def _month(value):
    try:
        return normalize_month(value)
    except (ValueError, TypeError):
        raise ValueError("Month must use YYYY-MM format.") from None


@finance_bp.get("/dashboard")
@jwt_required()
def dashboard():
    user = _user()
    if user is None:
        return jsonify(error="User account not found."), 404
    snapshot = financial_snapshot(user)
    budgets = Budget.query.filter_by(user_id=user.id, month=snapshot["month"]).all()
    total_savings = sum(goal.current_amount for goal in snapshot["goals"])
    goal_target = sum(goal.target_amount for goal in snapshot["goals"])
    spending_ratio = (
        snapshot["total_spent"] / user.monthly_income * 100
        if user.monthly_income > 0 else (150 if snapshot["total_spent"] else 0)
    )
    essential_burden = (
        snapshot["unpaid_essential_expenses"] / snapshot["remaining_balance"] * 100
        if snapshot["remaining_balance"] > 0 else (100 if snapshot["unpaid_essential_expenses"] else 0)
    )
    savings_pressure = (
        snapshot["remaining_savings_target"] / snapshot["remaining_balance"] * 100
        if snapshot["remaining_balance"] > 0 else (100 if snapshot["remaining_savings_target"] else 0)
    )
    analysis = analyze_finances(
        spending_ratio, essential_burden, snapshot["days_remaining"], savings_pressure
    )
    limit = daily_spending_limit(
        snapshot["remaining_balance"], snapshot["unpaid_essential_expenses"],
        snapshot["remaining_savings_target"], snapshot["days_remaining"], analysis["risk_score"],
    )
    insights = build_recommendations(snapshot, analysis, limit)
    return jsonify({
        "month": snapshot["month"],
        "monthly_income": user.monthly_income,
        "total_spent": round(snapshot["total_spent"], 2),
        "remaining_balance": round(snapshot["remaining_balance"], 2),
        "savings_progress": round(min(100, total_savings / goal_target * 100), 1) if goal_target else 0,
        "category_breakdown": [{"category": name, "amount": round(amount, 2)} for name, amount in snapshot["category_totals"].items()],
        "budget_utilization": [
            {"category": item.category.name, "budget": item.amount,
             "spent": round(snapshot["category_totals"].get(item.category.name, 0), 2),
             "utilization": round(snapshot["category_totals"].get(item.category.name, 0) / item.amount * 100, 1) if item.amount else 0}
            for item in budgets
        ],
        "recent_transactions": [item.to_dict() for item in snapshot["expenses"][:6]],
        "financial_health_score": analysis["health_score"],
        "spending_risk": {"score": analysis["risk_score"], "category": analysis["risk_category"]},
        "daily_spending_limit": limit["daily_limit"],
        "insights": insights,
        "income_vs_expense": [
            {"label": "Income", "amount": round(user.monthly_income, 2)},
            {"label": "Expenses", "amount": round(snapshot["total_spent"], 2)},
        ],
    })


@finance_bp.route("/budgets", methods=["GET", "POST"])
@jwt_required()
def budgets():
    user = _user()
    if user is None:
        return jsonify(error="User account not found."), 404
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        try:
            if "monthly_income" in data:
                user.monthly_income = _amount(data, "monthly_income")
            if "category" in data or "amount" in data:
                if "category" not in data or "amount" not in data:
                    return jsonify(error="Both category and amount are required to create a budget."), 400
                category = _category(data["category"])
                month = _month(data.get("month"))
                amount = _amount(data, "amount")
                budget = Budget.query.filter_by(user_id=user.id, category_id=category.id, month=month).first()
                if budget:
                    budget.amount = amount
                else:
                    budget = Budget(user_id=user.id, category_id=category.id, month=month, amount=amount)
                    db.session.add(budget)
            db.session.commit()
        except ValueError as error:
            db.session.rollback()
            return jsonify(error=str(error)), 400
    month = _month(request.args.get("month"))
    rows = Budget.query.filter_by(user_id=user.id, month=month).all()
    expenses = Transaction.query.filter(
        Transaction.user_id == user.id,
        Transaction.date >= month_bounds(month)[0],
        Transaction.date <= month_bounds(month)[1],
    ).all()
    spent = {}
    for expense in expenses:
        spent[expense.category_id] = spent.get(expense.category_id, 0) + expense.amount
    return jsonify(month=month, monthly_income=user.monthly_income, budgets=[
        {"id": item.id, "category": item.category.name, "amount": item.amount,
         "spent": round(spent.get(item.category_id, 0), 2),
         "remaining": round(item.amount - spent.get(item.category_id, 0), 2),
         "utilization": round(spent.get(item.category_id, 0) / item.amount * 100, 1) if item.amount else 0}
        for item in rows
    ])


@finance_bp.put("/budgets/<int:budget_id>")
@jwt_required()
def update_budget(budget_id):
    budget = Budget.query.filter_by(id=budget_id, user_id=int(get_jwt_identity())).first()
    if budget is None:
        return jsonify(error="Budget not found."), 404
    data = request.get_json(silent=True) or {}
    try:
        amount = _amount(data, "amount") if "amount" in data else budget.amount
        category_id = _category(data["category"]).id if "category" in data else budget.category_id
        month = _month(data["month"]) if "month" in data else budget.month
        duplicate = Budget.query.filter_by(
            user_id=budget.user_id, category_id=category_id, month=month
        ).filter(Budget.id != budget.id).first()
        if duplicate:
            return jsonify(error="A budget already exists for this category and month."), 409
        budget.amount = amount
        budget.category_id = category_id
        budget.month = month
        db.session.commit()
    except ValueError as error:
        db.session.rollback()
        return jsonify(error=str(error)), 400
    return jsonify(id=budget.id, category=budget.category.name, amount=budget.amount, month=budget.month)


@finance_bp.delete("/budgets/<int:budget_id>")
@jwt_required()
def delete_budget(budget_id):
    budget = Budget.query.filter_by(id=budget_id, user_id=int(get_jwt_identity())).first()
    if budget is None:
        return jsonify(error="Budget not found."), 404
    db.session.delete(budget)
    db.session.commit()
    return "", 204


@finance_bp.route("/expenses", methods=["GET", "POST"])
@jwt_required()
def expenses():
    user_id = int(get_jwt_identity())
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        try:
            category = _category(data.get("category"))
            amount = _amount(data, "amount")
            expense_date = _date(data.get("date"), "Date")
            description = str(data.get("description", "")).strip()
            if not description or len(description) > 240:
                return jsonify(error="Description must be between 1 and 240 characters."), 400
            payment_method = str(data.get("payment_method", "")).strip() or None
            if payment_method and len(payment_method) > 40:
                return jsonify(error="Payment method cannot exceed 40 characters."), 400
            transaction = Transaction(user_id=user_id, category_id=category.id, amount=amount,
                                      date=expense_date, description=description, payment_method=payment_method)
            db.session.add(transaction)
            db.session.commit()
            return jsonify(transaction=transaction.to_dict()), 201
        except ValueError as error:
            db.session.rollback()
            return jsonify(error=str(error)), 400

    query = Transaction.query.filter_by(user_id=user_id)
    start = request.args.get("start")
    end = request.args.get("end")
    category_name = request.args.get("category")
    try:
        if start:
            query = query.filter(Transaction.date >= _date(start, "Start date"))
        if end:
            query = query.filter(Transaction.date <= _date(end, "End date"))
        if category_name:
            query = query.join(Category).filter(func.lower(Category.name) == category_name.strip().lower())
    except ValueError as error:
        return jsonify(error=str(error)), 400
    rows = query.order_by(Transaction.date.desc(), Transaction.id.desc()).all()
    return jsonify(expenses=[item.to_dict() for item in rows])


@finance_bp.route("/expenses/<int:expense_id>", methods=["PUT", "DELETE"])
@jwt_required()
def expense_detail(expense_id):
    transaction = Transaction.query.filter_by(id=expense_id, user_id=int(get_jwt_identity())).first()
    if transaction is None:
        return jsonify(error="Expense not found."), 404
    if request.method == "DELETE":
        db.session.delete(transaction)
        db.session.commit()
        return "", 204
    data = request.get_json(silent=True) or {}
    try:
        if "amount" in data:
            transaction.amount = _amount(data, "amount")
        if "category" in data:
            transaction.category_id = _category(data["category"]).id
        if "date" in data:
            transaction.date = _date(data["date"], "Date")
        if "description" in data:
            description = str(data["description"]).strip()
            if not description or len(description) > 240:
                return jsonify(error="Description must be between 1 and 240 characters."), 400
            transaction.description = description
        if "payment_method" in data:
            payment_method = str(data["payment_method"]).strip() or None
            if payment_method and len(payment_method) > 40:
                return jsonify(error="Payment method cannot exceed 40 characters."), 400
            transaction.payment_method = payment_method
        db.session.commit()
    except ValueError as error:
        db.session.rollback()
        return jsonify(error=str(error)), 400
    return jsonify(transaction=transaction.to_dict())


@finance_bp.route("/savings", methods=["GET", "POST"])
@jwt_required()
def savings():
    user_id = int(get_jwt_identity())
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        name = str(data.get("name", "")).strip()
        if not name or len(name) > 100:
            return jsonify(error="Goal name must be between 1 and 100 characters."), 400
        try:
            target = _amount(data, "target_amount")
            current = _amount(data, "current_amount", required=False)
            deadline = _date(data.get("deadline"), "Deadline", required=False)
            goal = SavingsGoal(user_id=user_id, name=name, target_amount=target, current_amount=current or 0, deadline=deadline)
            db.session.add(goal)
            db.session.commit()
            return jsonify(goal=goal.to_dict()), 201
        except ValueError as error:
            db.session.rollback()
            return jsonify(error=str(error)), 400
    return jsonify(goals=[goal.to_dict() for goal in SavingsGoal.query.filter_by(user_id=user_id).order_by(SavingsGoal.created_at.desc()).all()])


@finance_bp.route("/savings/<int:goal_id>", methods=["PUT", "DELETE"])
@jwt_required()
def savings_detail(goal_id):
    goal = SavingsGoal.query.filter_by(id=goal_id, user_id=int(get_jwt_identity())).first()
    if goal is None:
        return jsonify(error="Savings goal not found."), 404
    if request.method == "DELETE":
        db.session.delete(goal)
        db.session.commit()
        return "", 204
    data = request.get_json(silent=True) or {}
    try:
        if "name" in data:
            name = str(data["name"]).strip()
            if not name or len(name) > 100:
                return jsonify(error="Goal name must be between 1 and 100 characters."), 400
            goal.name = name
        if "target_amount" in data:
            goal.target_amount = _amount(data, "target_amount")
        if "current_amount" in data:
            goal.current_amount = _amount(data, "current_amount")
        if "deadline" in data:
            goal.deadline = _date(data["deadline"], "Deadline", required=False)
        db.session.commit()
    except ValueError as error:
        db.session.rollback()
        return jsonify(error=str(error)), 400
    return jsonify(goal=goal.to_dict())
