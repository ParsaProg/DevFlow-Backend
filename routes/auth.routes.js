import { Router } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../configs/env.js";
import bcrypt from "bcryptjs";
import { prisma } from "../configs/prisma.js";
import accessTokenFunction from "../constants/access-token.js";

const authRouter = Router();

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
});

authRouter.post("/sign-up", async (req, res) => {
  try {
    const { email, firstName, lastName, password } = req.body;

    // Step 1 - basic validation
    if (!email || !firstName || !lastName || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    // Step 2 - check if user already exist
    // We use findUnique because the 'email' field has the @unique attribute in schema.prisma
    const existingUser = await prisma.user.findUnique({
      where: { email: email },
    });

    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User with this email already exist." });
    }

    // Step 3 - Hashing the Password
    // The second argument (10) is the "salt rounds" or cost factor

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        firstName,
        lastName,
        password: hashedPassword,
      },
    });

    // const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, {
    //   expiresIn: "1h",
    // });

    res.status(201).json({
      message: "User created successfully",
      user: {
        id: newUser.id,
        email: newUser.email,
        name: `${newUser.firstName}-${newUser.lastName}`,
      },
    });
  } catch (error) {
    console.error("Sign-up error", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

authRouter.post("/sign-in", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validation: Ensure both fields are provided.
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    // 2. Database Lookup: find the user by unique email.
    const user = await prisma.user.findUnique({
      where: { email: email },
    });

    // 3. Check Existence: If no user found, return a generic error
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 4. Password verification | authentication: Compare plain text input with the stored hash.
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 5 Token Generation: Create the JWT if credentials are correct
    const accessToken = jwt.sign({ userId: user.id }, JWT_SECRET, {
      expiresIn: "15m",
    });

    // 6. Generate Refresh Token (Long-lived)
    const refreshToken = jwt.sign(
      {
        userId: user.id,
      },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    // C. Save Refresh Token to Database (For revocation)
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: refreshToken },
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "lax", // CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in miliseconds
    });

    // 7 (Last Step). Response: Send sucess json message to user
    res.status(200).json({
      message: "Login successful!",
      user: {
        id: user.id,
        email: user.email,
        fullName: `${user.firstName}-${user.lastName}`,
      },
      refreshToken: refreshToken,
      accessToken: accessToken,
    });
  } catch (error) {
    console.error("Sign-in error:", error);
    res.status(500).json({ message: "Internal server error." });
  }
});

authRouter.post("/refresh", async (req, res) => {
  try {
    // Read the refresh token from secure incoming cookies
    const cookieRefreshToken = req.cookies?.["refreshToken"];

    if (!cookieRefreshToken) {
      return res.status(401).json({ message: "Refresh token missing" });
    }

    // Verify token validity
    const decoded = jwt.verify(cookieRefreshToken, JWT_SECRET);

    // Look up user data fields matching database records
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    });

    // Revocation check: Ensure token matches what's stored in the database
    if (!user || user.refreshToken !== cookieRefreshToken) {
      res.clearCookie("refreshToken", getCookieOptions());
      return res.status(401).json({ message: "Invalid session metadata." });
    }

    // Generate a fresh new access token
    const newAccessToken = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "15m" },
    );

    return res.status(200).json({
      message: "Successfully generated access-token",
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error("Refresh route error:", error);
    res.clearCookie("refreshToken", getCookieOptions());
    return res
      .status(401)
      .json({ message: "The refresh-token is expired or incorrect." });
  }
});

authRouter.post("/sign-out", async (req, res) => {
  try {
    // 1. Grab the refresh-token from frontend cookies. secure and lax.
    const cookieRefreshToken = req.cookies?.["refreshToken"];

    try {
      if (cookieRefreshToken) {
        // 2. Decode token to find the owner's database ID shell
        const decoded = jwt.verify(cookieRefreshToken, JWT_SECRET);

        // 3. Set the DB field to null so this specefic token is immdediately revoked every time user wants logout
        await prisma.user.update({
          where: { id: decoded.userId },
          data: { refreshToken: null },
        });
      }
    } catch (jwtError) {
      console.warn("JWt error is:", jwtError);
    }

    res.clearCookie("refreshToken", getCookieOptions());

    return res
      .status(200)
      .json({ success: true, message: "Logged out successfuly" });
  } catch (error) {
    console.warn("The logout error is: ", error);
  }
});

authRouter.post("/verify", async (req, res) => {
  try {
    const headerRefreshToken = req.cookies["refreshToken"];

    // Centralized cookie configuration options
    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax",
      // ⚡ THE LOCALHOST FIX: false in development, true in production
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    };

    // 1. Check the refresh token taken from api header
    if (!headerRefreshToken) {
      return res.status(401).json({ message: "Not logged in" });
    }

    // 2. Verify JWT signature
    const decoded = jwt.verify(headerRefreshToken, JWT_SECRET);

    // 3. Check against database - is this token still valid?
    const userToken = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        refreshToken: true,
      },
    });

    // User not found or token doesn't match database record
    if (!userToken || userToken.refreshToken !== headerRefreshToken) {
      res.clearCookie("refreshToken", cookieOptions); // Added options here to ensure clearing works seamlessly cross-origin
      return res.status(401).json({ message: "Invalid session, login again" });
    }

    // Check if expiring soon => issue new refresh token.
    const expireIn = decoded.exp * 1000 - Date.now();
    if (expireIn < 24 * 60 * 60 * 1000) {
      const newRefreshToken = jwt.sign(
        {
          userId: decoded.userId,
        },
        JWT_SECRET,
        { expiresIn: "7d" },
      );

      // Update in database
      await prisma.user.update({
        where: { id: userToken.id },
        data: { refreshToken: newRefreshToken },
      });

      // Issue the rotated refresh token using our corrected options
      res.cookie("refreshToken", newRefreshToken, cookieOptions);
    }

    // Issue new short-lived access token
    const accessToken = jwt.sign(
      {
        userId: userToken.id,
      },
      JWT_SECRET,
      { expiresIn: "15m" },
    );

    // Create a response for the frontend
    return res.json({
      accessToken,
      user: {
        id: userToken.id,
        email: userToken.email,
        firstName: userToken.firstName,
        lastName: userToken.lastName,
      },
    });
  } catch (error) {
    // Ensure error clearing uses identical options configurations
    res.clearCookie("refreshToken", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return res.status(401).json({ message: "Invalid session, login again" });
  }
});

export default authRouter;
