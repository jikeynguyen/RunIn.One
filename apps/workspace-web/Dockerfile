FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
ARG BFF_INTERNAL_URL=http://bff-gateway:8100
ARG NEXT_PUBLIC_AGENTICOS_URL=""
ENV BFF_INTERNAL_URL=${BFF_INTERNAL_URL}
ENV NEXT_PUBLIC_AGENTICOS_URL=${NEXT_PUBLIC_AGENTICOS_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ARG BFF_INTERNAL_URL=http://bff-gateway:8100
ENV BFF_INTERNAL_URL=${BFF_INTERNAL_URL}
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts
EXPOSE 3100
CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3100"]
