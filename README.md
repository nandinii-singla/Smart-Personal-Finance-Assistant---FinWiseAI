# FinWise AI

FinWise AI is a personal finance assistant built with React, Flask, SQLAlchemy and an explainable Mamdani fuzzy inference system. Fuzzy logic—not machine learning—produces the financial health, risk and savings scores.

## Architecture

- `frontend/`: React + Vite single-page app, with Tailwind CSS, React Router, Axios, Recharts and Lucide.
- `backend/routes/`: authenticated REST API.
- `backend/models/`: SQLAlchemy models for users, categories, budgets, transactions, savings goals, analysis history and recommendations.
- `backend/fuzzy_engine/`: independent scikit-fuzzy inference and daily spending calculations.
- `backend/services/`: financial snapshot calculations shared by API routes.
- SQLite is the local default. Set `DATABASE_URL` to a SQLAlchemy MySQL URL to use MySQL.

## Folder structure

```text
backend/
  routes/             Auth, dashboard, budgets, expenses, savings, analysis
  models/             SQLAlchemy entities and category initialization
  services/           Financial snapshots and recommendation generation
  fuzzy_engine/       Membership functions, rules, defuzzification
  tests/              Fuzzy scenarios and authenticated API tests
  app.py, config.py
frontend/
  src/components/     Shared UI and formatters
  src/pages/          Landing, dashboard, finance tools and advisor
  src/services/       Axios API client
  src/assets/
```

## Dependencies

- Backend: Flask, Flask-CORS, Flask-SQLAlchemy, Flask-JWT-Extended, scikit-fuzzy, NumPy, NetworkX and PyMySQL (for MySQL).
- Frontend: React, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide React and jsPDF.

## Requirements

- Python 3.10 or later
- Node.js 20 or later and npm
- MySQL 8+ only if not using SQLite

## Run locally

1. Copy `.env.example` to `.env` in the project root. Replace both signing keys before deployment. For MySQL, set `DATABASE_URL` to `mysql+pymysql://USER:PASSWORD@HOST:3306/DATABASE`. If you change the API URL for Vite, put `VITE_API_URL` in `frontend/.env`.
2. Install and start the backend:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   python app.py
   ```

   The API runs at `http://localhost:5000`; tables and supported expense categories are initialized at startup. The SQLite database is created locally.

3. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

   Open the Vite URL printed in the terminal (normally `http://localhost:5173`). To point to another API URL, set `VITE_API_URL` before starting Vite.

## Test and build

```powershell
cd backend
python -m pytest -q
cd ..\frontend
npm run build
```

## API outline

- Authentication: `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/profile`
- Dashboard: `GET /api/dashboard`
- Budgets: `GET/POST /api/budgets`, `PUT/DELETE /api/budgets/<id>`
- Expenses: `GET/POST /api/expenses`, `PUT/DELETE /api/expenses/<id>`
- Savings: `GET/POST /api/savings`, `PUT/DELETE /api/savings/<id>`
- Fuzzy analysis: `POST /api/analyze`, `GET /api/analysis/history`

All personal finance endpoints require a bearer JWT. Expense records, budgets, savings goals and analysis history are queried and modified in the authenticated user's scope.

## Fuzzy inference

The engine uses four inputs (spending ratio, essential-expense burden, days remaining and savings pressure) with overlapping triangular/trapezoidal membership functions. It evaluates a complete 108-rule Mamdani rule base and uses centroid defuzzification for health, risk and savings scores. The advisor response exposes the input ratios, membership grades and active rule strengths. The daily discretionary limit is calculated separately from the available balance after essential expenses and savings targets, then reduced for high fuzzy risk.

For a detailed beginner-friendly explanation of memberships, 108 rules,
defuzzification, activated-rule strengths and worked examples, see
[FUZZY_LOGIC_GUIDE.md](FUZZY_LOGIC_GUIDE.md).

Analysis is educational guidance, not professional financial advice. The MySQL deployment must use strong environment-specific signing keys and an appropriately secured database.
