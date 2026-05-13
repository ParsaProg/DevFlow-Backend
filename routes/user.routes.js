import { Router } from "express";
const userRouter = Router();

userRouter.get("/", async (req, res) => {
  res.send({ title: "Fetch all users" });
});
userRouter.get("/:id", async (req, res) => {
  res.send({ title: "Fetch user details" });
});
userRouter.post("/", async (req, res) => {
  res.send({ title: "CREATE new user" });
});
userRouter.put("/:id", async (req, res) => {
  res.send({ title: "UPDATE exists user with id" });
});
userRouter.delete("/:id", async (req, res) => {
  res.send({ title: "DELETE exists user with id" });
});

export default userRouter;
