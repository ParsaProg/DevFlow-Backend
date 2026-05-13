import express from "express";
import { PORT } from "./configs/env.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import authorize from "./middlewares/auth.middleware.js";

const app = express();

// This line parses the json req from the body!
app.use(express.json())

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
