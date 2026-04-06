FROM node:22-alpine AS base

FROM base AS dev
RUN npm install -g npm@latest
RUN adduser -D -h /home/vite vite
USER vite
WORKDIR /app
COPY --chown=vite:vite package*.json ./
RUN npm ci
COPY --chown=vite:vite . .
EXPOSE 5400
CMD ["npm", "start"]

FROM base AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine AS prod
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
