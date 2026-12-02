def build_recommendations(snapshot, result, daily_limit):
    items = []
    if snapshot["remaining_balance"] <= 0:
        items.append("Your remaining balance is insufficient; pause non-essential spending and review upcoming income.")
    if result["risk_score"] >= 75:
        items.append("Your daily spending should be reduced to protect your essential expenses and savings goals.")
    elif result["risk_score"] >= 50:
        items.append("Keep discretionary purchases within your daily limit while the month-end approaches.")
    if snapshot["total_spent"] > snapshot["monthly_income"]:
        items.append("Your spending is higher than your monthly allowance; review recent transactions.")
    if snapshot["unpaid_essential_expenses"] > snapshot["remaining_balance"]:
        items.append("Your remaining balance may not cover planned essential expenses.")
    if snapshot["remaining_savings_target"] > max(0, snapshot["remaining_balance"] - snapshot["unpaid_essential_expenses"]):
        items.append("Your remaining balance is not enough to cover both planned essentials and savings targets.")
    elif snapshot["remaining_savings_target"] > 0:
        items.append("Set aside the planned savings amount before spending from your remaining balance.")
    if not items:
        items.append("Your current spending pace is manageable; keep tracking expenses to stay on plan.")
    if daily_limit["daily_limit"] == 0 and snapshot["days_remaining"] > 0:
        items.append("No discretionary daily spending is available after planned essentials and savings.")
    return items
