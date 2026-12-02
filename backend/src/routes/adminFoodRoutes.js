import express from "express";

import {
  authenticateToken,
  requireAdmin
} from "../middleware/authMiddleware.js";

import {
  getAdminFoodOptions,
  getAllAdminFoods,
  getAdminFoodById,
  createAdminFood,
  updateAdminFood,
  updateAdminFoodStatus,
  deleteAdminFood
} from "../controllers/adminFoodController.js";

const router = express.Router();

router.use(authenticateToken, requireAdmin);

router.get("/", getAllAdminFoods);
router.get("/options", getAdminFoodOptions);
router.post("/", createAdminFood);
router.get("/:id", getAdminFoodById);
router.put("/:id", updateAdminFood);
router.patch("/:id/status", updateAdminFoodStatus);
router.delete("/:id", deleteAdminFood);

export default router;
