FROM node:22-alpine

# Prisma's schema engine needs OpenSSL, and it probes for it by running the
# openssl CLI. node:22-alpine ships neither the CLI nor the 1.1 compat libs, so
# without this Prisma guesses openssl-1.1.x and the engine fails to load.
RUN apk add --no-cache openssl ffmpeg

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/domain/package.json packages/domain/
COPY packages/scheduler/package.json packages/scheduler/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

RUN pnpm install --frozen-lockfile

COPY packages packages
COPY apps/api apps/api

RUN pnpm --filter @app/api exec prisma generate

EXPOSE 3434
CMD ["sh", "-c", "pnpm --filter @app/api migrate && pnpm --filter @app/api start"]
