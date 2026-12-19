# fs-own-app

Full stack Todo application used for the [Full Stack Open](https://fullstackopen.com/) Containers course (Part 12, chapter 4, exercises 22-23: *"My containerized dev env"* / *"My containerized prod env"*).

- `frontend/` — React + Vite frontend (`VITE_BACKEND_URL` points to the API)
- `backend/` — Express REST API (`/`, `/health`, `/statistics`, `/todos`) backed by MongoDB and Redis

The exercise repository containing the accompanying nginx reverse proxy and orchestration setup lives at:

https://github.com/Randolfjoan/fs-containers/tree/main/my-app

## Local development

### Backend (`backend/`)

```bash
cd backend
npm ci --maxsockets=5 --fetch-retries=5
npm run lint
npm test
npm run dev
```

Environment variables (dev defaults when running via Docker Compose):
- `PORT` (default: `3000`)
- `MONGO_URL` (optional in standalone mode; when unset, `/health` reports `mongo: "disabled"`)
- `REDIS_URL` (optional in standalone mode; when unset, `/health` reports `redis: "disabled"`)
- `CORS_ORIGIN` (optional comma-separated allowlist; open in dev when unset)
- `JSON_LIMIT` (default: `16kb`)

### Frontend (`frontend/`)

```bash
cd frontend
npm ci --maxsockets=5 --fetch-retries=5
npm run lint
npm test
npm run build
npm run dev
```

Environment variables:
- `VITE_BACKEND_URL` (default in Dockerfiles: `http://localhost:8080/api`)

## Docker & Docker Compose

Validate compose configurations:

```bash
docker compose -f backend/docker-compose.yml config -q
docker compose -f backend/docker-compose.dev.yml config -q
docker compose -f frontend/docker-compose.dev.yml config -q
```

Build and run the backend stack (Express + MongoDB + Redis):

```bash
docker compose -f backend/docker-compose.yml up --build -d
# ...
docker compose -f backend/docker-compose.yml down -v
```
