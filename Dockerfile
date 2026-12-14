# LivingGraph read service (app/server.mjs in hosted mode). No npm dependencies at runtime.
# Set the variables listed in docs/HOSTING.md. /data holds the index; mount a volume there where the host offers one.
FROM node:24-slim
WORKDIR /srv/livinggraph
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 LIVINGGRAPH_INDEX_DB=/data/evidence.sqlite
COPY package.json ./
COPY app ./app
COPY sdk ./sdk
COPY scripts/start-hosted.mjs scripts/check-hosting.mjs scripts/backup-index.mjs ./scripts/
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "scripts/start-hosted.mjs"]
