FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends nginx tini ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /srv/forum
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY src/ src/
COPY migrations/ migrations/
COPY nginx.conf deploy/start.sh deploy/wait-ready.mjs deploy/revision ./
ENV NODE_ENV=production
USER node
EXPOSE 10000
ENTRYPOINT ["/usr/bin/tini", "-g", "--", "/bin/bash", "start.sh"]
