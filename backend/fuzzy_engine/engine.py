from itertools import product

import numpy as np
import skfuzzy as fuzz
from skfuzzy import control as ctrl


SPENDING_TERMS = ("low", "moderate", "high", "very_high")
ESSENTIAL_TERMS = ("low", "medium", "high")
DAYS_TERMS = ("few", "moderate", "many")
SAVINGS_TERMS = ("low", "medium", "high")
RISK_TERMS = ("low", "moderate", "high", "critical")
HEALTH_TERMS = ("poor", "fair", "good", "excellent")
SAVINGS_OUTPUT_TERMS = ("poor", "needs_improvement", "good", "excellent")


def _build_system():
    spending = ctrl.Antecedent(np.arange(0, 151, 1), "spending")
    essential = ctrl.Antecedent(np.arange(0, 101, 1), "essential")
    days = ctrl.Antecedent(np.arange(0, 31, 1), "days")
    savings = ctrl.Antecedent(np.arange(0, 101, 1), "savings")
    risk = ctrl.Consequent(np.arange(0, 101, 1), "risk")
    health = ctrl.Consequent(np.arange(0, 101, 1), "health")
    savings_quality = ctrl.Consequent(np.arange(0, 101, 1), "savings_quality")

    spending["low"] = fuzz.trapmf(spending.universe, [0, 0, 25, 45])
    spending["moderate"] = fuzz.trimf(spending.universe, [25, 55, 85])
    spending["high"] = fuzz.trimf(spending.universe, [65, 95, 125])
    spending["very_high"] = fuzz.trapmf(spending.universe, [105, 130, 150, 150])
    essential["low"] = fuzz.trapmf(essential.universe, [0, 0, 20, 40])
    essential["medium"] = fuzz.trimf(essential.universe, [25, 50, 75])
    essential["high"] = fuzz.trapmf(essential.universe, [60, 80, 100, 100])
    days["few"] = fuzz.trapmf(days.universe, [0, 0, 4, 9])
    days["moderate"] = fuzz.trimf(days.universe, [5, 15, 25])
    days["many"] = fuzz.trapmf(days.universe, [20, 26, 30, 30])
    savings["low"] = fuzz.trapmf(savings.universe, [0, 0, 20, 40])
    savings["medium"] = fuzz.trimf(savings.universe, [25, 50, 75])
    savings["high"] = fuzz.trapmf(savings.universe, [60, 80, 100, 100])

    risk["low"] = fuzz.trapmf(risk.universe, [0, 0, 18, 35])
    risk["moderate"] = fuzz.trimf(risk.universe, [20, 40, 60])
    risk["high"] = fuzz.trimf(risk.universe, [45, 68, 86])
    risk["critical"] = fuzz.trapmf(risk.universe, [72, 88, 100, 100])
    health["poor"] = fuzz.trapmf(health.universe, [0, 0, 20, 40])
    health["fair"] = fuzz.trimf(health.universe, [25, 45, 65])
    health["good"] = fuzz.trimf(health.universe, [55, 75, 90])
    health["excellent"] = fuzz.trapmf(health.universe, [80, 92, 100, 100])
    savings_quality["poor"] = fuzz.trapmf(savings_quality.universe, [0, 0, 20, 40])
    savings_quality["needs_improvement"] = fuzz.trimf(savings_quality.universe, [25, 45, 65])
    savings_quality["good"] = fuzz.trimf(savings_quality.universe, [55, 75, 90])
    savings_quality["excellent"] = fuzz.trapmf(savings_quality.universe, [80, 92, 100, 100])

    rules = []
    rule_specs = []
    for spending_term, essential_term, days_term, savings_term in product(
        SPENDING_TERMS, ESSENTIAL_TERMS, DAYS_TERMS, SAVINGS_TERMS
    ):
        spend_level = SPENDING_TERMS.index(spending_term)
        essential_level = ESSENTIAL_TERMS.index(essential_term)
        days_level = 2 - DAYS_TERMS.index(days_term)
        savings_level = SAVINGS_TERMS.index(savings_term)
        risk_severity = spend_level * 2 + days_level + essential_level + savings_level
        risk_term = (
            "low" if risk_severity <= 2 else
            "moderate" if risk_severity <= 3 else
            "high" if risk_severity <= 5 else
            "critical"
        )
        if spending_term == "very_high":
            risk_term = "critical"

        health_severity = spend_level * 1.6 + essential_level * 1.5 + savings_level * 1.2 + days_level * 0.5
        health_term = (
            "excellent" if health_severity <= 1.5 else
            "good" if health_severity <= 4.5 else
            "fair" if health_severity <= 7.5 else
            "poor"
        )
        savings_severity = savings_level + essential_level * 0.35 + spend_level * 0.2
        savings_term_out = (
            "excellent" if savings_severity < 0.5 else
            "good" if savings_severity < 1.5 else
            "needs_improvement" if savings_severity < 2.5 else
            "poor"
        )

        antecedent = (
            spending[spending_term]
            & essential[essential_term]
            & days[days_term]
            & savings[savings_term]
        )
        label = f"{spending_term} spending, {essential_term} essentials, {days_term} days, {savings_term} savings pressure"
        rules.append(ctrl.Rule(
            antecedent,
            (risk[risk_term], health[health_term], savings_quality[savings_term_out]),
            label=label,
        ))
        rule_specs.append({
            "label": label,
            "terms": (spending_term, essential_term, days_term, savings_term),
            "outputs": {"risk": risk_term, "health": health_term, "savings_quality": savings_term_out},
        })

    return (spending, essential, days, savings), (risk, health, savings_quality), rules, rule_specs


_inputs, _outputs, _rules, _rule_specs = _build_system()
_control_system = ctrl.ControlSystem(_rules)


def analyze_finances(spending_ratio, essential_burden, days_remaining, savings_pressure):
    try:
        raw_values = {
            "spending": float(spending_ratio),
            "essential": float(essential_burden),
            "days": float(days_remaining),
            "savings": float(savings_pressure),
        }
    except (TypeError, ValueError):
        raise ValueError("Fuzzy inputs must be finite numbers.") from None
    if not all(np.isfinite(value) for value in raw_values.values()):
        raise ValueError("Fuzzy inputs must be finite numbers.")
    values = {
        "spending": float(np.clip(raw_values["spending"], 0, 150)),
        "essential": float(np.clip(raw_values["essential"], 0, 100)),
        "days": float(np.clip(raw_values["days"], 0, 30)),
        "savings": float(np.clip(raw_values["savings"], 0, 100)),
    }
    simulation = ctrl.ControlSystemSimulation(_control_system)
    for name, value in values.items():
        simulation.input[name] = value
    simulation.compute()

    memberships = {
        name: {
            term: round(float(fuzz.interp_membership(variable.universe, variable[term].mf, values[name])), 4)
            for term in variable.terms
        }
        for name, variable in zip(values, _inputs)
    }
    activated_rules = []
    for spec in _rule_specs:
        strength = min(
            memberships[input_name][term]
            for input_name, term in zip(values, spec["terms"])
        )
        if strength > 0:
            activated_rules.append({"rule": spec["label"], "strength": round(strength, 4), **spec["outputs"]})

    risk_score = round(float(simulation.output["risk"]), 1)
    health_score = round(float(simulation.output["health"]), 1)
    savings_score = round(float(simulation.output["savings_quality"]), 1)
    risk_category = (
        "Low" if risk_score < 25 else
        "Moderate" if risk_score < 50 else
        "High" if risk_score < 75 else
        "Critical"
    )
    savings_recommendation = (
        "Poor" if savings_score < 25 else
        "Needs Improvement" if savings_score < 50 else
        "Good" if savings_score < 75 else
        "Excellent"
    )
    return {
        "health_score": health_score,
        "risk_score": risk_score,
        "risk_category": risk_category,
        "savings_score": savings_score,
        "savings_recommendation": savings_recommendation,
        "memberships": memberships,
        "activated_rules": sorted(activated_rules, key=lambda rule: rule["strength"], reverse=True),
        "method": "Mamdani fuzzy inference with centroid defuzzification",
    }


def daily_spending_limit(remaining_balance, unpaid_essential_expenses, remaining_savings_target, days_remaining, risk_score):
    try:
        raw_values = (
            float(remaining_balance), float(unpaid_essential_expenses),
            float(remaining_savings_target), float(days_remaining), float(risk_score),
        )
    except (TypeError, ValueError):
        raise ValueError("Spending limit inputs must be finite numbers.") from None
    if not all(np.isfinite(value) for value in raw_values):
        raise ValueError("Spending limit inputs must be finite numbers.")
    balance = max(0.0, raw_values[0])
    essentials = max(0.0, raw_values[1])
    savings = max(0.0, raw_values[2])
    days = max(0, int(raw_values[3]))
    risk_score = raw_values[4]
    available = max(0.0, balance - essentials - savings)
    base_limit = available / days if days else 0.0
    multiplier = max(0.2, 1 - max(0.0, min(100.0, float(risk_score))) / 125) if risk_score >= 50 else 1.0
    return {
        "unadjusted_daily_limit": round(base_limit, 2),
        "daily_limit": round(base_limit * multiplier, 2),
        "available_amount": round(available, 2),
        "risk_adjustment": round(multiplier, 2),
    }
