import express from "express";
import rateLimit from "express-rate-limit";
import { getCurrentUser, login, logout } from "../controllers/auth.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";

const router = express.Router();


router.post("/login", rateLimit({windowMs:15*60*1000,limit:50,standardHeaders:true,legacyHeaders:false}), login);

router.get("/currentUser", authMiddleware, getCurrentUser);

router.post("/logout", authMiddleware, logout);


export default router;
