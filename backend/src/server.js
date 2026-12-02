import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";


import pool, { testDatabase } from "./config/database.js";
import foodRoutes from "./routes/foodRoutes.js";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
import adminCustomerRoutes from "./routes/adminCustomerRoutes.js";
import adminRestaurantRoutes from "./routes/adminRestaurantRoutes.js";
import adminFoodRoutes from "./routes/adminFoodRoutes.js";

dotenv.config();

const app = express();

app.use(helmet());

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to SmartBite AI Backend",
    status: "Running"
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      success: true,
      server: "online",
      database: "connected"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      server: "online",
      database: "disconnected"
    });
  }
});

app.use("/api/foods", foodRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);
app.use("/api/admin/restaurants", adminRestaurantRoutes);
app.use("/api/admin/foods", adminFoodRoutes);

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await testDatabase();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`SmartBite AI API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
