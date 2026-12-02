import express from "express";

import {
  authenticateToken,
  requireAdmin
} from "../middleware/authMiddleware.js";

import {
  getAllOrders,
  updateOrderStatus
} from "../controllers/adminOrderController.js";

const router = express.Router();

// Every route in this file requires an active administrator account.
router.use(authenticateToken, requireAdmin);

router.get("/", getAllOrders);
router.patch("/:id/status", updateOrderStatus);

export default router;
