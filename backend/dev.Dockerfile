FROM node:24-slim AS dev

WORKDIR /usr/src/app
RUN chown node:node /usr/src/app

USER node

COPY --chown=node:node package*.json ./

RUN NODE_OPTIONS=--dns-result-order=ipv4first npm ci --maxsockets=5 --fetch-retries=5 \
  && npm cache clean --force

COPY --chown=node:node . .

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["npm", "run", "dev"]
