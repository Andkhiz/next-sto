FROM node:22-alpine AS base
WORKDIR /app

# Установка зависимостей
FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

# Сборка приложения
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ВАЖНО: Временная переменная-заглушка для этапа сборки (валидация Prisma)
ENV DATABASE_URL="postgresql://myuser:mysecretpassword@postgres_db:5432/next_db_sto?schema=public"
ENV NEXT_TELEMETRY_DISABLED=1

# Генерируем Prisma Client
RUN npx prisma generate

# Отключаем телеметрию Next.js на время сборки
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Финальный легковесный образ для запуска
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma

EXPOSE 3000

CMD ["node", "server.js"]
