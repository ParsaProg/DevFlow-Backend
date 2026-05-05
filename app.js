import express from "express";
import { PORT } from "./config/env.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";

const app = express();
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.get("/", (req, res) => {
  res.send("Hello, it's route / or home");
});

app.listen(PORT, () => {
  console.log(`App is running on port http://localhost:${PORT}`);
});

export default app;
