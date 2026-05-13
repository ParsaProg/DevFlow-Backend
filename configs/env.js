import { config } from "dotenv";

config({ path: `.env.${process.env.NODE_ENV || "development"}.local` });

export const { PORT, NODE_ENV, DATABASE_URL, JWT_SECRET, JWT_SECRET_IN } = process.env;
