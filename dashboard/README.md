# WebhookEngine Dashboard

React 19 and Vite dashboard for the Webhook Delivery Engine.

## Local development

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:3000`.

## Configure the API

Copy `.env.example` to `.env.local` and set the public backend URL:

```env
VITE_API_BASE_URL=https://your-backend.example/api/v1
VITE_DEMO_API_KEY=
```

The API URL must use HTTPS when the dashboard is hosted on HTTPS GitHub Pages. Browsers block mixed HTTP/HTTPS requests.

## Build

```bash
npm run build
npm run preview
```

The production build is written to `dist/`.

## GitHub Pages deployment

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Set **Build and deployment → Source** to **GitHub Actions**.
4. Add repository variable `VITE_API_BASE_URL` with the deployed HTTPS API URL, including `/api/v1`.
5. Push to `main` or run **Deploy dashboard to GitHub Pages** manually.

The workflow is at the Git repository root: `.github/workflows/deploy-dashboard.yml`.

GitHub Pages hosts static files only. The Express API, PostgreSQL, Redis, and worker must remain running on a server or cloud host.
