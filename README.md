# fs-own-app

My full stack app used for the Full Stack Open Containers course
(chapter 4, exercises 22-23 "My containerized dev env" / "My containerized prod env").

- `frontend/` — React + Vite frontend (env `VITE_BACKEND_URL` points to the API)
- `backend/` — Express REST API (todos, statistics) backed by MongoDB and Redis

The Dockerfiles, nginx configs and docker-compose files for this app live in
the exercise repository:

https://github.com/Randolfjoan/fs-containers/tree/main/my-app
