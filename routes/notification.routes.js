import { Router } from "express";
import { prisma } from "../configs/prisma.js";

const notificationRouter = Router();

// 1. Fetch mixed notification pipeline streams (Direct + System news broadcasts)
notificationRouter.get("/", async (req, res) => {
  const userId = req.user?.userId; // Set by your JWT verification interceptor
  console.log(userId);

  try {
    const notifications = await prisma.notification.findMany({
      where: {
        OR: [
          { targetUser: userId },
          { targetUser: "*" }, // Pulls system global admin broadcasts
        ],
      },
      include: {
        sender: {
          select: {
            firstName: true,
            lastName: true,
            avatarUrl: true,
            email: true,
          },
        },
        project: {
          select: { name: true, id: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(notifications);
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed syncing alerts ledger.", error: error.message });
  }
});

notificationRouter.post("/:id/respond", async (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // Expects literals: "ACCEPT" or "DECLINE"
  const userId = req.user.userId;

  if (!["ACCEPT", "DECLINE"].includes(action)) {
    return res.status(400).json({ message: "Invalid action paradigm." });
  }

  try {
    const notification = await prisma.notification.findUnique({
      where: { id },
    });

    if (!notification || notification.targetUser !== userId) {
      return res.status(404).json({
        message: "Notification asset mismatch or unauthorized context.",
      });
    }

    if (notification.status !== "PENDING") {
      return res
        .status(400)
        .json({ message: "This request has already been finalized." });
    }

    if (action === "ACCEPT") {
      // Begin atomic sequential mapping across transactional fields
      await prisma.$transaction([
        // A. Upgrade status log
        prisma.notification.update({
          where: { id },
          data: { status: "ACCEPTED" },
        }),
        // B. Inject developer right into the targeted Project mapping table
        prisma.projectMember.create({
          data: {
            projectId: notification.projectId,
            userId: userId,
            role: "MEMBER", // Customize logic here if storing targeted roles inside database messages
          },
        }),
      ]);

      return res.status(200).json({
        message: "Successfully connected to project workspace structure.",
      });
    } else {
      // Decline Branch
      await prisma.notification.update({
        where: { id },
        data: { status: "DECLINED" },
      });
      return res
        .status(200)
        .json({ message: "Invitation request dismissed safely." });
    }
  } catch (error) {
    return res.status(500).json({
      message: "Processing breakdown during lifecycle mutation.",
      error: error.message,
    });
  }
});

export default notificationRouter;
