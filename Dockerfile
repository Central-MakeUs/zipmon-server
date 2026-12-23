# syntax=docker/dockerfile:1

# 배포용 이미지. 환경변수는 이미지에 굽지 않고 런타임에 주입한다.
#
#   docker build -t zip-mon-server:latest .
#   docker run --rm -p 3000:3000 --env-file .env zip-mon-server:latest

# ---- deps: 런타임 의존성만 설치 ----
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---- builder: devDependencies 포함 설치 후 컴파일 ----
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# ---- runner: dist + 런타임 의존성만 담은 최종 이미지 ----
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
CMD ["node", "dist/main"]
