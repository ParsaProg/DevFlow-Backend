import { JWT_SECRET } from "../configs/env.js";
import jwt from "jsonwebtoken";

const accessTokenFunction = ({ firstName, lastName, email, password }) => {
  console.log(
    `access-token generated with this name: ${firstName + " " + lastName}`,
  );
  return jwt.sign(
    {
      userId: `${firstName.toString().trim()} ${lastName.toString().trim()}`,
      email: email.toString().trim(),
      password: password.toString().trim(),
    },
    JWT_SECRET,
    { expiresIn: "15m" },
  );
};

export default accessTokenFunction;
