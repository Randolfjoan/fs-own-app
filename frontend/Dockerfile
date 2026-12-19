# Stage 1: run lint and unit tests.
FROM node:24-slim AS test-stage

WORKDIR /usr/src/app
RUN chown node:node /usr/src/app

USER node

COPY --chown=node:node package*.json ./

RUN NODE_OPTIONS=--dns-result-order=ipv4first npm ci --maxsockets=5 --fetch-retries=5 \
  && npm cache clean --force

COPY --chown=node:node . .

RUN npm run lint && npm run test

# Stage 2: build the static files for production.
# VITE_BACKEND_URL must be set BEFORE the build, otherwise it is not baked into the bundle.
FROM test-stage AS build-stage

ARG VITE_BACKEND_URL=http://localhost:8080/api
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL

RUN npm run build

# Stage 3: serve the static files with nginx.
FROM nginx:1.29-alpine

COPY --from=build-stage /usr/src/app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["wget", "-q", "--spider", "http://127.0.0.1:80/"]
