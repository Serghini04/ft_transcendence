import { fastify, UserPayload, type FastifyReply, type FastifyRequest } from "fastify";
import jwt, { TokenExpiredError, type JwtPayload } from "jsonwebtoken";
import dotenv from "dotenv";
import { secrets } from "../server";
import "fastify";
import axios from "axios";

dotenv.config();

export function generateJwtAccessToken({id, name, email}: {id: number; name:string; email: string}){
    if (!secrets?.JWT_SECRET) {
      throw new Error("JWT_SECRET is not defined");
    }
    const token = jwt.sign({ id: id, name: name, email: email }, secrets.JWT_SECRET, { expiresIn: "15m" })
    return token;
}

export async function authMiddleware(req: FastifyRequest, reply: FastifyReply) {
  if (!req.url.startsWith("/api/v1/auth/protect") && !req.url.startsWith("/api/v1/auth/setting/") && req.url.startsWith("/api/v1/auth/")) {
    console.error("Auth route, skipping middleware");
    return;
  }
  if (req.url.startsWith("/socket.io/")) {
    return;
  }

  const authHeader = req.headers.authorization;
  const accessToken = authHeader?.split(" ")[1];

  if (!accessToken) {
    return reply.status(401).send({ code: "NO_TOKEN" });
  }

  try {
    
    const decoded = jwt.verify(accessToken, secrets.JWT_SECRET!) as UserPayload;
    req.user = decoded;

    try {
      const chatServiceUrl = process.env.CHAT_SERVICE_URL || "http://localhost:3003";
      const response = await axios.get(`${chatServiceUrl}/api/v1/chat/user/exists/${decoded.id}`, {
        timeout: 5000
      });
      
      if (!response.data.exists) {
        console.error("Fuck ......");
        return reply.status(404).send({ 
          code: "NO_REFRESH_TOKEN", 
          message: "User not found in chat database" 
        });
      }
    } catch (chatError: any) {
      if (chatError.response?.status === 404) {
        console.error("Fuck ......");
        return reply.status(404).send({ 
          code: "NO_REFRESH_TOKEN", 
          message: "User not found in chat database" 
        });
      }
      console.error("Chat service check failed:", chatError.message);
    }
    
    return;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError || err instanceof jwt.JsonWebTokenError) {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        return reply.status(401).send({ code: "NO_REFRESH_TOKEN" });
      }
      
      try {
        const decodedRefresh = jwt.verify(
          refreshToken,
          secrets.JWT_REFRESH!
        ) as UserPayload;

        const newAccessToken = generateJwtAccessToken({
          id: decodedRefresh.id,
          name: decodedRefresh.name,
          email: decodedRefresh.email
        });

        return reply.send({
          code: "TOKEN_REFRESHED",
          accessToken: newAccessToken
        });

      } catch {
        return reply.status(403).send({ code: "REFRESH_INVALID" });
      }
    }

    return reply.status(403).send({ code: "INVALID_ACCESS_TOKEN" });
  }
}