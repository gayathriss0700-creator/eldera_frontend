# Eldera

Eldera is a React + Vite frontend with an Express API and MongoDB persistence. After signing in, the dashboard keeps health history, insights, alerts, family/provider views, and profile settings in one scrollable page.

## Requirements

- Node.js 20.19 or newer
- A running local MongoDB instance, or a MongoDB Atlas connection URI

## Configure and run the backend

In PowerShell:

```powershell
cd .\backend
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend\.env` and set `MONGODB_URI` to your local MongoDB URI or Atlas URI. Generate a unique session-signing secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set the generated value as `JWT_SECRET` in `backend\.env`. Keep this file private; it is excluded from version control.

Then start the API:

```powershell
npm install
npm run dev
```

The API listens on port `5000` by default. Check its database connection at `http://localhost:5000/api/health`.

## Run the frontend

In a second terminal:

```powershell
cd .\eldera_frontend
npm install
npm run dev
```

Open the Vite URL, register an account, and then sign in with that account. During local development, the frontend calls the API on the same host at port `5000`. To use another API URL, set `VITE_API_URL` in `eldera_frontend\.env.local`, for example `http://localhost:5000/api`.

## Deploy the frontend and API

The frontend and Express API must both be deployed; the local backend is not reachable by a production frontend. The frontend uses `VITE_API_URL` when configured and otherwise defaults in production to `https://eldera-backend.onrender.com/api`. Deploy the `backend` directory as a Node.js service using `npm start`, and configure these backend environment variables in the hosting provider:

- `MONGODB_URI` — your MongoDB connection URI
- `JWT_SECRET` — a unique secret of at least 32 characters
- `CLIENT_ORIGIN` — the exact deployed frontend origin, without a trailing slash (for example, `https://your-app.vercel.app`)
- `NODE_ENV=production`

Confirm the API is healthy at `https://your-api-host/api/health`. If the API URL differs from the production default, add `VITE_API_URL=https://your-api-host/api` to the frontend host's production environment variables and redeploy the frontend. `VITE_API_URL` is included at build time, so changing it requires a new frontend deployment. Do not put database credentials or `JWT_SECRET` in frontend environment variables.

Vercel preview deployments on `*.vercel.app` are accepted by the backend CORS configuration. Set the production frontend origin as `CLIENT_ORIGIN` on Render and redeploy after changing it.

## API structure

- `backend/server.js` and `backend/src/app.js` — startup, middleware, and route mounting
- `backend/src/config/database.js` — Mongoose connection
- `backend/src/models/` — users, health readings, alerts, and reminders
- `backend/src/routes/` — authentication, workspace bootstrap, profile, readings, alerts, and reminders
- `backend/src/middleware/auth.js` — session authentication and account scoping

All user-owned records are scoped to the signed-in account. Passwords are hashed, and authentication uses an HTTP-only cookie. The API includes request validation, CORS allow-listing, security headers, and rate limiting on authentication routes.

## Current limitations

- Family and provider pages include prototype/sample content; consent-based account linking and shared patient records are not implemented.
- AI insights are rule-based demonstrations, not a clinically validated model.
- SOS is a demo action and does not contact emergency services.
- Health readings must be entered by the user; the application does not measure vitals or provide diagnosis/treatment advice.
