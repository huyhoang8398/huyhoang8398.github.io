# Build the site.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Only the built files. GitHub Pages is deployed from this stage.
FROM scratch AS static
COPY --from=build /app/dist /

# Default: serve the site with nginx on port 8080, without root.
FROM nginxinc/nginx-unprivileged:stable-alpine AS serve
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=3s --start-period=3s CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
