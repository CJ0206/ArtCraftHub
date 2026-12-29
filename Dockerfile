# Multi-arch friendly: node:alpine publishes amd64, arm64 and armv7 images.
FROM node:22-alpine

# "upgrade" picks up Alpine security fixes that are newer than the Node image.
RUN apk upgrade --no-cache && apk add --no-cache unzip su-exec

ENV NODE_ENV=production \
    DATA_DIR=/data \
    PORT=8080

WORKDIR /srv
COPY server.js VERSION default-apps.json store-fallback.json ./
COPY public ./public
COPY entrypoint.sh /entrypoint.sh

# The container starts as root, fixes /data permissions, then runs the app as "node".
RUN chmod +x /entrypoint.sh && mkdir -p /data && chown -R node:node /data
VOLUME /data
EXPOSE 8080

# Filled in by the build workflow, and shown under Settings > About this hub.
ARG HUB_VERSION=""
ARG HUB_BUILD_REASON=""
ARG HUB_BUILT_AT=""
ENV HUB_VERSION=$HUB_VERSION \
    HUB_BUILD_REASON=$HUB_BUILD_REASON \
    HUB_BUILT_AT=$HUB_BUILT_AT
LABEL org.opencontainers.image.version=$HUB_VERSION

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "server.js"]
