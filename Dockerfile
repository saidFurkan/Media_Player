FROM node:24-bookworm-slim AS client
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:24-bookworm-slim

# YouTube changes often. To update yt-dlp, change both values; the checksum is
# the "yt-dlp_linux" line in the release's SHA2-256SUMS file.
ARG YTDLP_VERSION=2026.12.12
ARG YTDLP_SHA256=57fb976d662123be366065e364f0f4a8924007c2988c7b1ca3b309201333cc7a

RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates ffmpeg \
	&& rm -rf /var/lib/apt/lists/*
ADD --checksum=sha256:${YTDLP_SHA256} --chmod=755 \
	https://github.com/yt-dlp/yt-dlp/releases/download/${YTDLP_VERSION}/yt-dlp_linux \
	/usr/local/bin/yt-dlp

ENV NODE_ENV=production LANG=C.UTF-8
WORKDIR /app/server

# Install dependencies first so this layer is cached until the lockfile changes
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# Files belong to "node" so that "docker compose watch" can update them
COPY --chown=node:node server/ ./
COPY --from=client /app/client/dist ../client/dist

USER node
EXPOSE 8000
CMD ["node", "index.js"]
