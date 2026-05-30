import { Router } from "express";
import { prisma } from "../configs/prisma.js";

const projectRouter = Router();

projectRouter.post("/new", async (req, res) => {
  try {
    // 1. Get the name and the description from body request
    const { name, description } = req.body;

    // 2. A simple check for the name exist and not send as undefined or null from the user
    if (!name) {
      return res
        .status(401)
        .json({ message: "The name field is required to fill" });
    }

    // 4. Insert data in postgresql database
    const newProject = await prisma.project.create({
      data: {
        name: name,
        description: description || "",
      },
    });

    res.status(201).json({ message: `The ${name} project created` });
  } catch (projectAdditionError) {
    console.error("Project addition error: ", projectAdditionError);
  }
});

export default projectRouter;
