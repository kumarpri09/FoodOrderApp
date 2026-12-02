import express from "express";

import {
  authenticateToken,
  requireAdmin
} from "../middleware/authMiddleware.js";

import {
  getAllCustomers,
  getCustomerById,
  getCustomerOrders,
  updateCustomerStatus
} from "../controllers/adminCustomerController.js";

const router = express.Router();

// Every customer-management endpoint requires an active administrator.
router.use(authenticateToken, requireAdmin);

router.get("/", getAllCustomers);
router.get("/:id/orders", getCustomerOrders);
router.get("/:id", getCustomerById);
router.patch("/:id/status", updateCustomerStatus);

export default router;
