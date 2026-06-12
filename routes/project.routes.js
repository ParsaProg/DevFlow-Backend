import { Router } from "express";
import { prisma } from "../configs/prisma.js";
import { Role } from "@prisma/client";

const projectRouter = Router();

projectRouter.post("/new", async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res
        .status(400)
        .json({ message: "The name field is required to fill" });
    }

    if (!req.user || !req.user.id) {
      return res
        .status(401)
        .json({ message: "Unauthorized. User session profile not detected" });
    }

    const creatorUserId = req.user.id;

    const newProject = await prisma.project.create({
      data: {
        name: name,
        description: description || "",
        members: {
          create: { userId: creatorUserId, role: "ADMIN" }, // Hardcoded string if Role enum isn't globally imported
        },
      },
      include: { members: true },
    });

    // Return the response so your frontend fetch registers a true 'addProject.ok'
    return res.status(201).json({
      message: `The ${name} project created`,
      project: newProject,
    });
  } catch (projectAdditionError) {
    console.error("Project addition error: ", projectAdditionError);

    return res.status(500).json({
      message: "Internal server error while compiling database parameters.",
    });
  }
});

projectRouter.get("/", async (req, res) => {
  try {
    // 1. Ensure the user identity is populated by you're authorize middleware
    if (!req.user || !req.user.id) {
      return res
        .status(401)
        .json({ message: "Unauthorized, Active session profile not found." });
    }

    const currentUserId = req.user.id;

    // 2. Query projects filtred by the mebmers relation list
    const userProjects = await prisma.project.findMany({
      where: {
        members: {
          some: { userId: currentUserId },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            issues: true,
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({ success: true, projects: userProjects });
  } catch (error) {
    console.error("The project fetching error: ", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

projectRouter.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const project = await prisma.project.findUnique({
      where: {
        id: id, // Since you do not have a "slug" field in the schema, we must look up by id
      },
      include: {
        // 1. Matches your ProjectMember[] relation name
        members: {
          include: {
            user: true, // Pulls the actual user profile info for each member
          },
        },
        // 2. Changed from board to boards, and nested columns properly inside it
        boards: {
          include: {
            columns: {
              orderBy: {
                position: "asc", // Validated: Column model has a position field!
              },
              include: {
                tasks: true, // Pulls tasks inside the kanban column if needed
              },
            },
          },
        },
        // 3. Fetches the issues linked to this project
        issues: {
          include: {
            assignee: true, // Validated: Issue has an assignee relation!
          },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    return res.status(200).json(project);
  } catch (error) {
    console.error("The load project board view error: ", error);
    return res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
});

projectRouter.post("/:id/invite", async (req, res) => {
  const { id } = req.params;
  const { email, role } = req.body;

  // 🟢 FIX: Check for req.user.userId since that's what your JWT payload contains!
  if (!req.user || !req.user.userId) {
    return res
      .status(401)
      .json({ message: "Unauthorized, the user id and token is not valid" });
  }

  // Normalize it to a local variable to keep the rest of your Prisma code clean
  const senderUserId = req.user.userId;

  if (!email) {
    return res.status(400).json({ message: "Email address is required" });
  }

  const sanitizedEmail = email.trim().toLowerCase();

  try {
    const targetUser = await prisma.user.findFirst({
      where: {
        email: { equals: sanitizedEmail, mode: "insensitive" },
      },
    });

    if (!targetUser) {
      return res
        .status(404)
        .json({ message: "No user found with this email address" });
    }

    const existingInvite = await prisma.notification.findFirst({
      where: {
        projectId: id,
        targetUser: targetUser.id,
        status: "PENDING",
        type: "PROJECT_INVITE",
      },
    });

    if (existingInvite) {
      return res.status(400).json({
        message: "An invitation request is already pending for this developer.",
      });
    }

    const existingMembership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: id,
          userId: targetUser.id,
        },
      },
    });

    if (req?.user.userId === existingMembership?.["userId"]) {
      return res
        .status(400)
        .json({ message: `You are the ${existingMembership?.['role'].toString().toLocaleLowerCase()} of this project.` });
    }

    if (existingMembership) {
      return res
        .status(400)
        .json({ message: "The developer is already a member of this project" });
    }

    const project = await prisma.project.findUnique({ where: { id } });
    const projectName = project ? project.name : "a workspace";

    // Create the notification
    const newNotification = await prisma.notification.create({
      data: {
        type: "PROJECT_INVITE",
        status: "PENDING",
        title: "Project Collaboration Request",
        message: `You have been requested to join ${projectName} as a ${role || "MEMBER"}.`,
        targetUser: targetUser.id, // Explicitly targets Elina's real ID string
        senderId: senderUserId, // 🟢 FIXED: Now saves your actual user ID string instead of NULL!
        projectId: id,
      },
    });

    return res.status(201).json({
      message: "Invitation request dispatched cleanly.",
      newMember: newNotification,
    });
  } catch (error) {
    console.error("Invitation pipeline error:", error);
    return res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
});

export default projectRouter;
