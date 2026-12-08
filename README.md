# Ledgerly - Expense Tracker (MERN)

Full-stack expense manager. Monorepo with a React client and an Express/MongoDB API.

## Structure

```
expense-tracker/
├── client/    React (Vite) app: Context API, Recharts, Vitest + RTL
├── server/    Express/Mongoose REST API with JWT authentication and Jest + Supertest
│   └── SNIPPETS.md   API contract and implementation reference
└── README.md
```

## Features

- Auth: register / login / logout, JWT, bcrypt, route guards (client + API)
- Dashboard: balance, income, expenses, budget progress, recent transactions, overview chart, quick add
- Transactions: add / edit / delete, custom categories, recurring toggle, optional attachment
- History: backend pagination, combinable filters, search, CSV export
- Analytics: week / month / 3 months / year, category donut, trend bar/line
- Accounts, budgets (50/75/90/100% warnings, per-category), savings goals

## Setup

```bash
# API
cd server
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm install
npm run dev

# Client (new terminal)
cd client
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

## Environment variables

| App    | Variable          | Purpose                                         |
|--------|-------------------|-------------------------------------------------|
| server | `MONGO_URI`       | MongoDB Atlas connection string                 |
| server | `JWT_SECRET`      | Long random string                              |
| server | `JWT_EXPIRES_IN`  | Token lifetime, default `1d`                    |
| server | `CLIENT_ORIGINS`  | Comma-separated allowed frontend origins        |
| server | `PORT`            | Default `5000`                                  |
| client | `VITE_API_URL`    | API base URL ending in `/api`                   |

## Testing

```bash
cd server && npm test     # Jest + Supertest (in-memory MongoDB)
cd client && npm test     # Vitest + React Testing Library
```

## API endpoints

See `server/SNIPPETS.md` section 0 for the full list (method, path, purpose, auth).

## Deployment

- Hostinger KVM VPS with Docker Compose: see [DEPLOYMENT.md](./DEPLOYMENT.md).
- The production stack builds the React frontend, runs the Express API, and persists MongoDB data in a named Docker volume.

## Known limitations

- DNS, TLS certificates, and the existing host Nginx container are managed on the VPS; see [DEPLOYMENT.md](./DEPLOYMENT.md).
