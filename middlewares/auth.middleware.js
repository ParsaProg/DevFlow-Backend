import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../configs/env.js";

const authorize = (request, response, next) => {
  const authHeader = request.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return response
      .status(401)
      .json({ message: "Unauthorized, authentication key does not provide." });
  }

  const token = authHeader.split(" ")[1];
  console.log("JWT_SECRET is:", JWT_SECRET);
  console.log("Token received:", token);

  try {
    const decoded = jwt.verify(token.trim(), JWT_SECRET.trim());
    request.user = decoded;
    next();
  } catch (error) {
    console.log("JWT_VERIFYATION_ERROR", error);
    return response
      .status(401)
      .json({ message: "Unauthorized, authentication-key is innocorect." });
  }
};

export default authorize;
