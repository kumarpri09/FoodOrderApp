import express from "express";

import {
  authenticateToken,
  requireAdmin
} from "../middleware/authMiddleware.js";

import {
  getAllRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  updateRestaurantStatus
} from "../controllers/adminRestaurantController.js";

const router = express.Router();

router.use(authenticateToken, requireAdmin);

router.get("/", getAllRestaurants);
router.post("/", createRestaurant);
router.get("/:id", getRestaurantById);
router.put("/:id", updateRestaurant);
router.patch("/:id/status", updateRestaurantStatus);

export default router;
