# Ledgerly Expense Manager

Ledgerly is a full-stack expense management application built with MongoDB, Express, React, and Node.js. It supports individual user accounts, transaction tracking, budgets, analytics, savings goals, and recurring transactions.

## Features

- **Authentication:** registration, login, logout, bcrypt password hashing, expiring JWTs, and protected frontend and API routes.
- **Dashboard:** current balance, all-time income and expenses, monthly budget progress, account balances, savings goal progress, recent transactions, upcoming recurring schedules, and an income-versus-expense chart.
- **Transactions:** create, edit, and delete income and expenses with category, account, date, note, recurring schedule, and optional attachment.
- **Attachments:** PNG, JPEG, or PDF files up to 5 MB are stored in MongoDB, can be downloaded by their owner, and can be replaced or removed while editing.
- **Transaction history:** backend pagination, combinable type/category/account/date/amount filters, text search, and CSV export using active filters.
- **Categories:** built-in income and expense categories plus user-created categories. Custom expense categories can also have budgets.
- **Analytics:** income, expenses, net savings, spending by category, and trends across week, month, three-month, and year ranges.
- **Accounts:** multiple cash, bank, credit-card, wallet, and savings accounts with individual and combined balances.
- **Budgets:** monthly overall and category budgets with progress and threshold warnings.
- **Savings goals:** targets, progress, target dates, and contribution history.
- **Recurring transactions:** daily, weekly, monthly, and yearly schedules. Due entries are processed on login and by a standalone job runner.

## Technology

- **Frontend:** React 18, React Router, Context API, Recharts, Vite, Vitest, and React Testing Library.
- **Backend:** Node.js, Express, Mongoose, Zod, JWT, bcryptjs, Multer, Jest, and Supertest.
- **Database:** MongoDB.

## Project structure

```text
client/
  src/
    components/       Reusable UI components
    context/          Authentication context
    hooks/            Fetching and debounce hooks
    pages/            Dashboard and feature pages
    services/         API client and endpoint methods
    __tests__/        Frontend tests
server/
  src/
    config/           Environment and database configuration
    controllers/      Request handlers
    jobs/             Recurring transaction processor and CLI runner
    middleware/       Authentication, validation, uploads, and errors
    models/           Mongoose models
    routes/           REST API routes
    validators/       Zod request schemas
  tests/              Jest and Supertest tests
docker-compose.yml    VPS application stack
DEPLOYMENT.md         VPS deployment and cron instructions
```

## Local development

### Prerequisites

- Node.js 20 or newer and npm.
- MongoDB running locally, or a MongoDB Atlas connection string.

### Configure the environment

From the repository root, copy the example files:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

Edit `server\.env` and set `MONGO_URI` to your local MongoDB or Atlas URI. Replace `JWT_SECRET` with a long, random secret. The example client URL points to the local API at `http://localhost:5000/api`.

### Start the API

In a terminal:

```powershell
Set-Location server
npm install
npm run dev
```

The API listens on port `5000` by default. Check `http://localhost:5000/api/health` for the health response.

### Start the frontend

In a second terminal:

```powershell
Set-Location client
npm install
npm run dev
```

Open the Vite URL printed in the terminal (typically `http://localhost:5173`).

## Environment variables

### Local API (`server/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `MONGO_URI` | Yes | MongoDB connection string. The example uses `mongodb://127.0.0.1:27017/expense-tracker`. |
| `JWT_SECRET` | Yes | Secret used to sign access tokens. Use a long random value and keep it private. |
| `JWT_EXPIRES_IN` | No | JWT lifetime; defaults to `1d`. |
| `CLIENT_ORIGINS` | No | Comma-separated allowed browser origins; defaults to `http://localhost:5173`. |
| `PORT` | No | API port; defaults to `5000`. |
| `NODE_ENV` | No | Runtime mode; defaults to `development`. |

### Frontend (`client/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `VITE_API_URL` | No | API base URL ending in `/api`; defaults to `http://localhost:5000/api`. |

### Docker Compose deployment (`.env`)

The repository-root `.env.example` is for the Docker Compose deployment. It documents the MongoDB container credentials/database, the API JWT secret and CORS origin, and the frontend API URL. Copy it to `.env`, replace the placeholder secrets with unique values, and do not commit `.env`.

## API reference

All API routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`. Errors use a JSON response with a `message` and, for validation errors, optional `details`.

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `GET` | `/api/health` | Health check | No |
| `POST` | `/api/auth/register` | Register and create a default Cash account | No |
| `POST` | `/api/auth/login` | Authenticate and issue a JWT | No |
| `POST` | `/api/auth/logout` | Logout (the client discards its token) | Yes |
| `GET` | `/api/auth/me` | Get the current profile | Yes |
| `PUT` | `/api/auth/me` | Update profile details | Yes |
| `GET` | `/api/transactions` | List transactions with pagination, filters, and search | Yes |
| `POST` | `/api/transactions` | Create a transaction; accepts JSON or multipart form data | Yes |
| `GET` | `/api/transactions/export` | Export filtered transaction history as CSV | Yes |
| `GET` | `/api/transactions/:id` | Get one transaction | Yes |
| `GET` | `/api/transactions/:id/attachment` | Download its attachment | Yes |
| `PUT` | `/api/transactions/:id` | Update a transaction, replace an attachment, or send `{ "removeAttachment": true }` | Yes |
| `DELETE` | `/api/transactions/:id` | Delete a transaction | Yes |
| `GET` | `/api/categories` | List the current user's custom categories | Yes |
| `POST` | `/api/categories` | Create a custom category | Yes |
| `DELETE` | `/api/categories/:id` | Delete a custom category | Yes |
| `GET` | `/api/accounts` | List accounts and calculated balances | Yes |
| `POST` | `/api/accounts` | Create an account | Yes |
| `PUT` | `/api/accounts/:id` | Update an account | Yes |
| `DELETE` | `/api/accounts/:id` | Delete an account with no transactions | Yes |
| `GET` | `/api/budgets?month=YYYY-MM` | Get overall and category budgets with spending | Yes |
| `PUT` | `/api/budgets` | Create or update an overall/category budget | Yes |
| `DELETE` | `/api/budgets/:id` | Delete a budget | Yes |
| `GET` | `/api/goals` | List savings goals | Yes |
| `POST` | `/api/goals` | Create a savings goal | Yes |
| `PUT` | `/api/goals/:id` | Update a savings goal | Yes |
| `POST` | `/api/goals/:id/contributions` | Add a goal contribution | Yes |
| `DELETE` | `/api/goals/:id` | Delete a savings goal | Yes |
| `GET` | `/api/analytics/summary` | Dashboard totals, recent transactions, and overview | Yes |
| `GET` | `/api/analytics?range=week\|month\|3months\|year` | Range-based totals, category breakdown, and trends | Yes |
| `GET` | `/api/analytics/monthly` | Monthly income and expense totals | Yes |
| `GET` | `/api/analytics/categories` | Expense totals by category | Yes |

Transaction list and CSV export support `type`, `category`, `account`, `from`, `to`, `minAmount`, `maxAmount`, and `search`; the list additionally supports `page` and `limit`. Uploads accept the `attachment` field with PNG, JPEG, or PDF files up to 5 MB.

## Testing

Run the backend and frontend suites separately:

```powershell
Set-Location server
npm test

Set-Location ..\client
npm test
```

The backend tests use `mongodb-memory-server`; its MongoDB binary may need to download the first time tests run. Frontend tests use Vitest and React Testing Library.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the Docker Compose VPS setup, reverse-proxy configuration, health checks, backups, and recurring-job cron schedule. The provided Compose stack defaults to MongoDB in a private container with persistent storage. To use MongoDB Atlas instead, configure `MONGO_URI` with the Atlas URI and allow the VPS IP address in the Atlas network access list.

### Live application

- **Frontend:** [expense-tracker.vaibhavupadhyay.tech](https://expense-tracker.vaibhavupadhyay.tech)
- **API health:** [GET /api/health](https://expense-tracker.vaibhavupadhyay.tech/api/health) — currently responds with `{"status":"ok"}`.

## Known limitations

- Account-to-account transfers are not supported. Record real earnings as income once; moving money between your own accounts should not be counted as income or expense.
- Opening account balances contribute to balances but are not included in income analytics.
- Recurring occurrences are processed by the login check and the scheduled job. The VPS cron is configured in `DEPLOYMENT.md`; run `npm run job:recurring` from the backend container to process due items manually.
- `server/tests/transactions.test.js` is currently a placeholder, so the required transaction CRUD and cross-user-isolation backend tests remain unfinished. Complete these tests and run the backend suite before claiming full required test coverage.
