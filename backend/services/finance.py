import calendar
from datetime import date
import re

from models import Budget, Category, SavingsGoal, Transaction


def month_bounds(month):
    year, month_number = (int(part) for part in month.split("-"))
    last_day = calendar.monthrange(year, month_number)[1]
    return date(year, month_number, 1), date(year, month_number, last_day)


def current_month():
    return date.today().strftime("%Y-%m")


def normalize_month(month=None):
    month = month or current_month()
    if not isinstance(month, str) or not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", month):
        raise ValueError("Month must use YYYY-MM format.")
    month_bounds(month)
    return month


def financial_snapshot(user, month=None):
    month = normalize_month(month)
    start, end = month_bounds(month)
    expenses = Transaction.query.filter(
        Transaction.user_id == user.id,
        Transaction.date >= start,
        Transaction.date <= end,
    ).order_by(Transaction.date.desc()).all()
    total_spent = sum(item.amount for item in expenses)
    remaining = user.monthly_income - total_spent
    essential_budget = (
        Budget.query.join(Category)
        .filter(Budget.user_id == user.id, Budget.month == month, Category.essential.is_(True))
        .all()
    )
    essential_budget_by_category = {item.category_id: item.amount for item in essential_budget}
    essential_spent = {}
    for expense in expenses:
        if expense.category.essential:
            essential_spent[expense.category_id] = essential_spent.get(expense.category_id, 0) + expense.amount
    unpaid_essentials = sum(
        max(0, amount - essential_spent.get(category_id, 0))
        for category_id, amount in essential_budget_by_category.items()
    )
    goals = SavingsGoal.query.filter_by(user_id=user.id).all()
    remaining_savings_target = sum(max(0, goal.target_amount - goal.current_amount) for goal in goals)
    days_remaining = max(0, (end - date.today()).days + 1) if end >= date.today() else 0
    category_totals = {}
    for expense in expenses:
        category_totals[expense.category.name] = category_totals.get(expense.category.name, 0) + expense.amount
    return {
        "month": month,
        "monthly_income": user.monthly_income,
        "expenses": expenses,
        "total_spent": total_spent,
        "remaining_balance": remaining,
        "unpaid_essential_expenses": unpaid_essentials,
        "remaining_savings_target": remaining_savings_target,
        "days_remaining": min(30, days_remaining),
        "category_totals": category_totals,
        "goals": goals,
    }
