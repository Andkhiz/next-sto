import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import pg from 'pg'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

// 1. Создаем объект конфигурации для пула
const poolConfig: pg.PoolConfig = {};

// 2. Проверяем, передан ли DATABASE_URL (это происходит в рантайме внутри Docker)
if (process.env.DATABASE_URL) {
  poolConfig.connectionString = process.env.DATABASE_URL;
} else {
  // 3. Если переменной нет (локальный запуск npm run dev на Windows) — подставляем локальные параметры
  poolConfig.user = 'myuser';
  poolConfig.password = 'mysecretpassword';
  poolConfig.host = 'localhost';
  poolConfig.port = 5433;
  poolConfig.database = 'next_db_sto';
}

// Драйвер pg инициализируется строго в момент выполнения кода, а не вшивается при сборке
const pool = new pg.Pool(poolConfig)
const adapter = new PrismaPg(pool)

export const prisma = globalForPrisma.prisma || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
