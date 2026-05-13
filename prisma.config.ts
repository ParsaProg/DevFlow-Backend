import { defineConfig, env } from "prisma/config";
import { config } from "dotenv";
import path from "path";

config({ path: path.join(__dirname, ".env.development.local") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
});
