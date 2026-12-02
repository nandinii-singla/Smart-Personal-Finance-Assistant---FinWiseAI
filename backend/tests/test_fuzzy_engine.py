from fuzzy_engine import analyze_finances, daily_spending_limit


def test_fuzzy_engine_returns_explainable_outputs_for_distinct_scenarios():
    comfortable = analyze_finances(20, 10, 25, 10)
    strained = analyze_finances(140, 95, 2, 90)

    assert 0 <= comfortable["health_score"] <= 100
    assert 0 <= comfortable["risk_score"] <= 100
    assert comfortable["risk_score"] < strained["risk_score"]
    assert comfortable["health_score"] > strained["health_score"]
    assert comfortable["memberships"]["spending"]["low"] > 0
    assert strained["activated_rules"]
    assert strained["risk_category"] in {"Low", "Moderate", "High", "Critical"}


def test_fuzzy_rules_cover_reference_risk_scenarios():
    low = analyze_finances(10, 10, 26, 10)
    moderate_spending_few_days = analyze_finances(55, 10, 2, 10)
    high_spending_few_days = analyze_finances(95, 10, 2, 10)
    very_high_spending = analyze_finances(140, 10, 20, 10)

    assert low["risk_category"] == "Low"
    assert moderate_spending_few_days["risk_category"] == "High"
    assert high_spending_few_days["risk_category"] == "Critical"
    assert very_high_spending["risk_category"] == "Critical"


def test_daily_limit_never_allocates_essential_or_savings_money():
    result = daily_spending_limit(100, 30, 50, 4, 80)

    assert result["available_amount"] == 20
    assert result["daily_limit"] <= 5
    assert daily_spending_limit(10, 20, 5, 4, 20)["daily_limit"] == 0
    assert daily_spending_limit(100, 0, 0, 0, 0)["daily_limit"] == 0


def test_fuzzy_engine_clips_boundaries_and_rejects_non_finite_inputs():
    bounded = analyze_finances(-10, 140, 50, 200)

    assert bounded["memberships"]["spending"]["low"] == 1
    assert bounded["memberships"]["essential"]["high"] == 1
    assert bounded["memberships"]["days"]["many"] == 1
    assert bounded["memberships"]["savings"]["high"] == 1
    try:
        analyze_finances(float("nan"), 0, 0, 0)
    except ValueError as error:
        assert "finite" in str(error)
    else:
        raise AssertionError("Non-finite fuzzy inputs must be rejected.")
