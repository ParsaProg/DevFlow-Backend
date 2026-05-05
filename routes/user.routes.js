import { Router } from "express";

const userRouter = Router();

userRouter.get("/", (req, res) => {
  res.send({ title: "Fetch all users" });
});
userRouter.get("/:id", (req, res) => {
  res.send({ title: "Fetch user details" });
});
userRouter.post("/", (req, res) => {
  res.send({ title: "CREATE new user" });
});
userRouter.put("/:id", (req, res) => {
  res.send({ title: "UPDATE exists user with id" });
});
userRouter.delete("/:id", (req, res) => {
  res.send({ title: "DELETE exists user with id" });
});

export default userRouter;
