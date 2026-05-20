import express from "express";
import { PORT } from "./configs/env.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import authorize from "./middlewares/auth.middleware.js";
import cors from "cors";

const app = express();

// This line parses the json req from the body!
app.use(express.json());
app.use((req, res, next) => {
  const cookieHeader = req.headers.cookie;
  req.cookies = {};
  if (cookieHeader) {
    cookieHeader.split(";").forEach((cookie) => {
      const [key, value] = cookie.trim().split("=");
      req.cookies[key] = decodeURIComponent(value);
    });
  }
  next();
});

app.use(cors({ origin: "http://localhost:3000", credentials: true }));

// Initializing the routes!
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", authorize, userRouter);
app.get("/", (req, res) => {
  res.send("Hello, it's route / or home");
});

app.listen(PORT, () => {
  console.log(`App is running on port http://localhost:${PORT}`);
});

export default app;
