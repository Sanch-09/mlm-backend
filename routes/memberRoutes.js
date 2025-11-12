import express from "express";
import {
  registerMember,
  loginMember,
  getProfile,
  getDownline,
} from "../controllers/memberController.js";

const router = express.Router();

router.post("/register", registerMember);
router.post("/login", loginMember);
router.get("/profile/:code", getProfile);
router.get("/downline/:code", getDownline);

export default router;
