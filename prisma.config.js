const { defineConfig } = require('@prisma/config');

// Динамически определяем URL: если есть DATABASE_URL (в докере) — берем его.
// Иначе (локально на Windows) — берем порт 5433
const databaseUrl = process.env.DATABASE_URL || "postgresql://myuser:mysecretpassword@localhost:5433/next_db_sto?schema=public";

module.exports = defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    url: databaseUrl,
  },
});
