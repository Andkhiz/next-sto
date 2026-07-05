const { defineConfig } = require('@prisma/config');

module.exports = defineConfig({
  schema: './prisma/schema.prisma',
  datasource: {
    // Внутри Docker-сети адрес всегда строго postgres_db и порт 5432
    url: "postgresql://myuser:mysecretpassword@postgres_db:5432/next_db_sto?schema=public",
  },
});
