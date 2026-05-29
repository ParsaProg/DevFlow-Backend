import { Router } from "express";

const projectRouter = Router();

projectRouter.post("/new", async (req, res) => {
  return res.json({ message: "Create a new project." });
});

export default projectRouter;
