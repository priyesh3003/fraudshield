# FraudShield – Smart Transaction Monitoring System

A learning/portfolio project that demonstrates transaction management, rule-based risk scoring, REST APIs, SQL, MongoDB, and a small Python service.

> **Important:** This is an educational prototype using simulated transactions. It is not a banking system and must not be used to approve, decline, or block real payments.

## Technology
- Frontend: HTML, CSS, vanilla JavaScript
- Main API: Node.js, Express.js
- Structured data: MySQL
- Risk analysis: Python + FastAPI
- Alerts and investigation records: MongoDB

## How it works
1. The browser sends a transaction to the Express API.
2. Express checks the account and saves the transaction in MySQL.
3. Express derives simple behavioural features from recent transaction history.
4. Express sends those features to the Python risk service.
5. Python applies transparent rules and returns a score from 0–100.
6. Express updates the MySQL transaction and stores a MongoDB alert when the score is medium/high.
7. The dashboard reads summary, transaction, and alert endpoints.

## Prerequisites
- Node.js 18+
- Python 3.10+
- MySQL 8+
- MongoDB Atlas account or local MongoDB
- Git (optional)

## 1. Create databases
Run the SQL script in MySQL Workbench or the MySQL command line:

```bash
mysql -u root -p < database/schema.sql
```

It creates `fraudshield_db` and inserts two sample accounts. Change the sample data if needed.

## 2. Configure the backend
```bash
cd backend
cp .env.example .env
npm install
```

Edit `.env` with your MySQL and MongoDB connection details.

Start the backend:
```bash
npm run dev
```
The API runs at `http://localhost:5000`.

## 3. Configure and start the Python risk engine
Open a second terminal:
```bash
cd fraud-engine
python -m venv .venv
```

Activate it:
- Windows PowerShell: `.venv\Scripts\Activate.ps1`
- macOS/Linux: `source .venv/bin/activate`

Install and run:
```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: `http://localhost:8000/health`

## 4. Open the frontend
Open `frontend/index.html` in your browser. If browser restrictions interfere with API requests, run a simple static server from the project root:
```bash
python -m http.server 5500
```
Then visit `http://localhost:5500/frontend/`.

## Demo accounts
The SQL seed creates:
- Account `1001`
- Account `1002`

No real customer information is included.

## Try a transaction
From the dashboard, submit a transaction for account `1001`:
- Amount: `25000`
- Location: `Ludhiana`
- Device ID: `device-new`
- Type: `UPI`

Submit several transactions quickly to see the velocity rule. Use a new device ID to trigger the new-device rule.

## API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and database status |
| GET | `/api/dashboard/summary` | Dashboard metrics |
| GET | `/api/transactions` | List transactions |
| POST | `/api/transactions` | Create and analyse transaction |
| GET | `/api/transactions/:id` | Transaction details |
| GET | `/api/alerts` | List fraud alerts |
| PATCH | `/api/alerts/:id/status` | Update alert status |
| GET | `/api/investigations` | List investigation records |
| POST | `/api/investigations` | Add an investigation note |

## Risk rules (initial prototype)
- Amount greater than or equal to ₹20,000: +30
- 3 or more previous transactions in the last 10 minutes: +30
- New device for the account: +20
- Location differs from the latest known location: +20

Scores are capped at 100:
- 0–29: LOW
- 30–69: MEDIUM
- 70–100: HIGH

These are illustrative rules, not industry standards. They are deliberately simple so you can explain and improve them.

## Suggested next improvements
1. Add authentication and role-based access before exposing this beyond localhost.
2. Add pagination, stronger input validation, and automated tests.
3. Add charts and filters.
4. Add a labelled, suitable dataset and evaluate an ML model separately.
5. Add retry handling and idempotency for the Python service.
