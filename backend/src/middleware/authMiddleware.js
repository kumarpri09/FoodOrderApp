import jwt from "jsonwebtoken";
import pool from "../config/database.js";

export async function authenticateToken(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication token required"
    });
  }

  let decoded;

  try {
    const token = authorization.slice(7);
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token"
    });
  }

  try {
    // Always retrieve the current role and account status from PostgreSQL.
    const result = await pool.query(
      `SELECT id, role, is_active
       FROM users
       WHERE id = $1`,
      [decoded.sub]
    );

    const user = result.rows[0];

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: "Account is unavailable or inactive"
      });
    }

    req.user = {
      id: user.id,
      role: user.role
    };

    next();
  } catch (error) {
    console.error("Authentication database error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify account permissions"
    });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Administrator access required"
    });
  }

  next();
}
