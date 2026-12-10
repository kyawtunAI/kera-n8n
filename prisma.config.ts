import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7 config. The CLI (prisma db push / studio) reads the connection
// URL from here; DATABASE_URL comes from .env (loaded above via dotenv).
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
