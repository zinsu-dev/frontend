
# CDI frontend

## Run locally

Start the FastAPI backend from `backend/` with `uvicorn main:app --reload`, then
install the frontend dependencies and start Vite:

```bash
npm install
npm run dev
```

The frontend uses `http://127.0.0.1:8000` as its API during development. Set
`VITE_API_URL` in the frontend environment to override it. The production build
uses `VITE_API_URL` from `.env.production` or the frontend hosting environment.
