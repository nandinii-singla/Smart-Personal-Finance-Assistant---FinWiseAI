# FinWise AI: Fuzzy Logic Learning Guide

This guide explains how FinWise AI uses fuzzy logic to turn personal-finance
numbers into understandable risk, health and savings assessments.

Unlike a machine-learning model, this system uses explicit rules that a person
can inspect. The implementation is in
`backend/fuzzy_engine/engine.py`, and it uses the Python `scikit-fuzzy`
library.

## What fuzzy logic does

Traditional rules might use one hard boundary:

```text
If spending ratio is over 85%, mark risk as High.
```

Fuzzy logic allows values to belong to several categories at the same time.
For example, a spending ratio of 80 could be moderately high and also high,
with different membership grades.

The system therefore answers questions such as:

- How much is spending "high"?
- How many days remaining is "few"?
- How much savings pressure is "low"?
- Which financial states are similar to the user's situation?

## Full inference pipeline

The `/api/analyze` route performs these steps:

1. `financial_snapshot()` calculates the user's current financial position.
2. The route converts that position into four percentage or time inputs.
3. `analyze_finances()` fuzzifies the inputs.
4. A complete rule base determines risk, health and savings-quality output
   terms.
5. `scikit-fuzzy` combines the output membership functions.
6. Centroid defuzzification converts the combined result into a 0-100 score.
7. The final API response also includes memberships and activated rules.

The route is implemented in `backend/routes/analysis.py`. The financial
snapshot is implemented in `backend/services/finance.py`.

## Four crisp inputs

A crisp input is an ordinary number. The system calculates these in
`backend/routes/analysis.py`:

| Input | Name in engine | Meaning | Range |
|---|---|---|---|
| Spending ratio | `spending` | Total spending as a percentage of monthly income | 0-150 |
| Essential-expense burden | `essential` | Unpaid essential expenses as a percentage of the remaining balance | 0-100 |
| Days remaining | `days` | Days left in the selected month | 0-30 |
| Savings pressure | `savings` | Remaining savings targets as a percentage of the remaining balance | 0-100 |

Before inference, each input is clipped to its universe:

- Spending: 0 to 150
- Essential burden: 0 to 100
- Days: 0 to 30
- Savings pressure: 0 to 100

Non-numeric and non-finite values, such as `NaN`, are rejected.

### Examples

If the user earns 1000 and spent 200:

```text
spending = 200 / 1000 * 100 = 20
```

If unpaid essential expenses are 300 and the remaining balance is 500:

```text
essential = 300 / 500 * 100 = 60
```

If savings targets have 100 left and the remaining balance is 500:

```text
savings = 100 / 500 * 100 = 20
```

## Fuzzification

Fuzzification converts a crisp number into membership grades. A membership
grade is between 0 and 1:

- `0` means that the input is not in that category.
- `1` means full membership.
- Values between 0 and 1 mean partial membership.

The engine uses three kinds of membership shapes:

- `trimf`: triangular membership function
- `trapmf`: trapezoidal membership function

Trapezoidal functions let a category have a flat full-membership section.

### Spending categories

The engine defines `spending` on 0 through 150:

| Term | Shape and points |
|---|---|
| `low` | Trapezoid `[0, 0, 25, 45]` |
| `moderate` | Triangle `[25, 55, 85]` |
| `high` | Triangle `[65, 95, 125]` |
| `very_high` | Trapezoid `[105, 130, 150, 150]` |

For example, with a spending ratio of 55:

- The membership in `low` is 0.
- The membership in `moderate` is 1.
- The memberships in `high` and `very_high` are 0.

A value of 75 belongs partially to `moderate` and partially to `high`.

### Essential-expense categories

The `essential` universe is 0 through 100:

- `low`: `[0, 0, 20, 40]`
- `medium`: `[25, 50, 75]`
- `high`: `[60, 80, 100, 100]`

### Days categories

The `days` universe is 0 through 30:

- `few`: `[0, 0, 4, 9]`
- `moderate`: `[5, 15, 25]`
- `many`: `[20, 26, 30, 30]`

### Savings-pressure categories

The `savings` universe is 0 through 100:

- `low`: `[0, 0, 20, 40]`
- `medium`: `[25, 50, 75]`
- `high`: `[60, 80, 100, 100]`

## Membership example

For an input:

```python
result = analyze_finances(
    spending_ratio=140,
    essential_burden=95,
    days_remaining=2,
    savings_pressure=90,
)
```

The response contains the membership grade for every term:

```json
"memberships": {
  "spending": {
    "low": 0,
    "moderate": 0,
    "high": 0,
    "very_high": 1
  },
  "essential": {
    "low": 0,
    "medium": 0,
    "high": 1
  },
  "days": {
    "few": 1,
    "moderate": 0,
    "many": 0
  },
  "savings": {
    "low": 0,
    "medium": 0,
    "high": 1
  }
}
```

These are not scores. They indicate how strongly the crisp values match each
linguistic category.

## Rule base

This project uses a Mamdani fuzzy rule base.

The rule base is built by a Cartesian product:

```text
4 spending terms
* 3 essential terms
* 3 days terms
* 3 savings terms
= 108 rules
```

Every combination is represented as an AND rule:

```text
IF spending is X
AND essential burden is Y
AND days remaining is Z
AND savings pressure is W
THEN output risk is R
AND output health is H
AND output savings quality is S
```

For example:

```text
IF spending is very_high
AND essential is high
AND days is few
AND savings is high
THEN risk is critical
AND health is poor
AND savings quality is poor
```

The project creates these rules and labels at startup in `_build_system()`.
The generated label makes it possible to explain which rules were active.

## How rule strengths are calculated

Each rule is an AND combination. The engine uses the minimum membership grade
of the four input terms:

```text
rule_strength = min(
    spending_membership,
    essential_membership,
    days_membership,
    savings_membership
)
```

The minimum represents the least-strong condition in the rule. This is because
the rule requires every condition to be true to some degree.

The response exposes active rules only if their strength is greater than zero.
They are sorted from strongest to weakest.

Example:

```text
spending membership in high = 0.8
essential membership in medium = 0.6
days membership in few = 1.0
savings membership in low = 0.4

rule strength = min(0.8, 0.6, 1.0, 0.4) = 0.4
```

## How output terms are chosen

The code calculates a severity index for each combination, then maps that index
to an output term.

### Risk

The risk severity formula is:

```text
risk severity =
    spending level * 2
  + reversed days level
  + essential level
  + savings level
```

`days_level` is reversed because fewer remaining days represent higher risk:

```text
few      -> 2
moderate -> 1
many     -> 0
```

The result is mapped as:

| Severity | Risk term |
|---|---|
| 0-2 | `low` |
| 3 | `moderate` |
| 4-5 | `high` |
| 6 or greater | `critical` |

Any rule with `spending = very_high` is forced to `critical`.

### Health

The health severity formula is:

```text
health severity =
    spending level * 1.6
  + essential level * 1.5
  + savings level * 1.2
  + days level * 0.5
```

Here, `days_level` is not reversed; a larger categorical level means more days.
The resulting term is mapped as:

| Severity | Health term |
|---|---|
| up to 1.5 | `excellent` |
| 1.5-4.5 | `good` |
| 4.5-7.5 | `fair` |
| above 7.5 | `poor` |

### Savings quality

The savings-quality severity formula is:

```text
savings severity =
    savings level
  + essential level * 0.35
  + spending level * 0.2
```

| Severity | Savings term |
|---|---|
| below 0.5 | `excellent` |
| 0.5-1.5 | `good` |
| 1.5-2.5 | `needs_improvement` |
| 2.5 or greater | `poor` |

## Defuzzification

After the activated rules fire, they contribute fuzzy output shapes. The
`scikit-fuzzy` control system combines those shapes and returns a crisp
number with centroid defuzzification.

Centroid defuzzification means:

```text
crisp output = center of area of the combined output membership shape
```

This project calls it in `analyze_finances()` and rounds the three results to
one decimal place:

- `health_score`
- `risk_score`
- `savings_score`

Each output has its own membership universe from 0 to 100.

## Output membership functions

### Risk

| Term | Shape |
|---|---|
| `low` | `[0, 0, 18, 35]` |
| `moderate` | `[20, 40, 60]` |
| `high` | `[45, 68, 86]` |
| `critical` | `[72, 88, 100, 100]` |

The final numeric score is categorized:

- Below 25: `Low`
- 25 to below 50: `Moderate`
- 50 to below 75: `High`
- 75 or greater: `Critical`

### Financial health

| Term | Shape |
|---|---|
| `poor` | `[0, 0, 20, 40]` |
| `fair` | `[25, 45, 65]` |
| `good` | `[55, 75, 90]` |
| `excellent` | `[80, 92, 100, 100]` |

There is no separate health-category label in the API. The current
implementation returns the numeric `health_score`.

### Savings quality

| Term | Shape |
|---|---|
| `poor` | `[0, 0, 20, 40]` |
| `needs_improvement` | `[25, 45, 65]` |
| `good` | `[55, 75, 90]` |
| `excellent` | `[80, 92, 100, 100]` |

The final numeric score is categorized:

- Below 25: `Poor`
- 25 to below 50: `Needs Improvement`
- 50 to below 75: `Good`
- 75 or greater: `Excellent`

## Daily spending limit

The daily spending limit is not one of the three fuzzy outputs. It is
calculated separately in `daily_spending_limit()`:

```text
available = remaining balance
             - unpaid essential expenses
             - remaining savings target

unadjusted daily limit = available / days remaining
```

If days remaining is zero, the limit is zero.

If the fuzzy risk score is at least 50, the base limit is multiplied by:

```text
risk adjustment = max(0.2, 1 - risk score / 125)
```

Below risk 50, the multiplier is 1.0. This means the formula never reserves
less than 20 percent of the available base limit in this branch.

For example:

```text
remaining balance        = 100
unpaid essentials        = 30
remaining savings target = 50
days remaining           = 4
risk score               = 80

available = 100 - 30 - 50 = 20
base limit = 20 / 4 = 5
adjustment = 1 - 80 / 125 = 0.36
daily limit = 5 * 0.36 = 1.8
```

The project formula does not allocate essential or savings money as
discretionary spending.

## API response

A typical `/api/analyze` response contains:

```json
{
  "inputs": {
    "spending_ratio": 140,
    "essential_expense_burden": 95,
    "days_remaining": 2,
    "savings_pressure": 90
  },
  "outputs": {
    "financial_health_score": 10.5,
    "spending_risk_score": 94.2,
    "spending_risk_category": "Critical",
    "savings_score": 9.8,
    "savings_recommendation": "Poor",
    "memberships": {},
    "activated_rules": [],
    "method": "Mamdani fuzzy inference with centroid defuzzification"
  }
}
```

The API should expose real membership and activated-rule values; the empty
objects above are only an abbreviated example.

The API also stores the result in `FinancialAnalysis` and stores the generated
recommendations separately.

## Explainability

Two fields make the result understandable:

### `memberships`

Shows how much each crisp input belongs to every fuzzy term.

### `activated_rules`

Shows which rule labels fired and their strengths. Only rules with strength
above zero are included. This lets the UI explain why a score changed.

For example, one result can say that the spending value is both `high` and
`very_high`, and display the strongest rule labels that influenced the result.

## Running and testing it

Start the backend:

```powershell
cd backend
& ".\.venv\Scripts\python.exe" app.py
```

Run the fuzzy-engine tests:

```powershell
cd backend
& ".\.venv\Scripts\python.exe" -m pytest -q tests/test_fuzzy_engine.py
```

The tests cover:

- Comfortable versus strained financial scenarios
- Low, moderate, high and critical risk boundaries
- Daily-limit protection for essential and savings money
- Input clipping
- Rejection of non-finite values

You can experiment directly in Python:

```powershell
cd backend
& ".\.venv\Scripts\python.exe"
```

```python
from fuzzy_engine import analyze_finances

print(analyze_finances(20, 10, 25, 10))
print(analyze_finances(140, 95, 2, 90))
```

## Important implementation details

- `_build_system()` constructs the system once when `engine.py` is imported.
- `ctrl.ControlSystemSimulation()` creates a fresh simulation for every analysis.
- `np.clip()` protects boundary values from falling outside a universe.
- The system uses AND rules (`&`) with minimum activation strengths.
- It uses centroid defuzzification for crisp 0-100 outputs.
- Risk, health and savings quality are rule-based; the engine is not trained from
  historical data.
- The implementation is educational financial guidance, not professional
  financial advice.
