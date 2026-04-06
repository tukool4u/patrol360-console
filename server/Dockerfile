FROM node:22-alpine AS base

FROM base AS prod
RUN npm install -g npm@latest
RUN adduser -D -h /home/express express
USER express
WORKDIR /app
COPY --chown=express:express package*.json ./
RUN npm ci --omit=dev
COPY --chown=express:express src/ ./src/
EXPOSE 4000
CMD ["node", "src/server.js"]
HEALTHCHECK --interval=30s --timeout=3s CMD wget --spider http://127.0.0.1:4000/health || exit 1

FROM base AS dev
RUN npm install -g npm@latest
RUN adduser -D -h /home/express express
RUN mkdir -p /var/log/p360 && chown express:express /var/log/p360
USER express
WORKDIR /app
COPY --chown=express:express package*.json ./
RUN npm ci
EXPOSE 4000
CMD ["node", "--watch", "src/server.js"]
