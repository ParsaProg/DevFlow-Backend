import express from "express";
import { PORT } from "./configs/env.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import authorize from "./middlewares/auth.middleware.js";
import cors from "cors";
import projectRouter from "./routes/project.routes.js";
import notificationsRouter from "./routes/notification.routes.js";

const baseEndpoint = "/api/v1";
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

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Initializing the routes!
app.use(`${baseEndpoint}/auth`, authRouter);
app.use(`${baseEndpoint}/users`, authorize, userRouter);
app.use(`${baseEndpoint}/projects`, authorize, projectRouter);
app.use(`${baseEndpoint}/notifications`, authorize, notificationsRouter);
app.get("/", (req, res) => {
  res.send("Hello, it's route / or home");
});

app.listen(PORT, () => {
  console.log(`App is running on port http://localhost:${PORT}`);
});

export default app;
