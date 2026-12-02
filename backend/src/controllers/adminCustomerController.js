import pool from "../config/database.js";

// Validate PostgreSQL BIGINT IDs.
function isValidId(id) {
  return typeof id === "string" && /^\d+$/.test(id);
}

// GET /api/admin/customers
export async function getAllCustomers(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const search = String(req.query.search || "").trim();

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM users
       WHERE role = 'customer'
       AND (
         $1 = ''
         OR full_name ILIKE $2
         OR email ILIKE $2
         OR COALESCE(phone, '') ILIKE $2
       )`,
      [search, `%${search}%`]
    );

    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.phone,
         u.is_active,
         u.created_at,
         u.updated_at,
         COUNT(o.id)::int AS total_orders
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       AND (
         $1 = ''
         OR u.full_name ILIKE $2
         OR u.email ILIKE $2
         OR COALESCE(u.phone, '') ILIKE $2
       )
       GROUP BY u.id
       ORDER BY u.created_at DESC
       LIMIT $3 OFFSET $4`,
      [search, `%${search}%`, limit, offset]
    );

    const total = countResult.rows[0].total;

    return res.json({
      success: true,
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Admin get customers error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve customers"
    });
  }
}

// GET /api/admin/customers/:id
export async function getCustomerById(req, res) {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID"
    });
  }

  try {
    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.phone,
         u.role,
         u.is_active,
         u.created_at,
         u.updated_at,
         COUNT(o.id)::int AS total_orders,
         COALESCE(SUM(o.total_amount), 0)::numeric(12, 2) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.id = $1 AND u.role = 'customer'
       GROUP BY u.id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    return res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin get customer error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve customer"
    });
  }
}

// GET /api/admin/customers/:id/orders
export async function getCustomerOrders(req, res) {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID"
    });
  }

  try {
    const customerResult = await pool.query(
      `SELECT id FROM users
       WHERE id = $1 AND role = 'customer'`,
      [id]
    );

    if (customerResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    const result = await pool.query(
      `SELECT
         o.id,
         o.delivery_address,
         o.subtotal,
         o.delivery_fee,
         o.total_amount,
         o.status,
         o.created_at,
         o.updated_at,
         COALESCE(
           json_agg(
             json_build_object(
               'id', oi.id,
               'food_item_id', oi.food_item_id,
               'food_name', oi.food_name,
               'quantity', oi.quantity,
               'unit_price', oi.unit_price,
               'line_total', oi.line_total
             )
             ORDER BY oi.id
           ) FILTER (WHERE oi.id IS NOT NULL),
           '[]'::json
         ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [id]
    );

    return res.json({
      success: true,
      customer_id: id,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("Admin get customer orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve customer orders"
    });
  }
}

// PATCH /api/admin/customers/:id/status
export async function updateCustomerStatus(req, res) {
  const { id } = req.params;
  const { is_active } = req.body;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid customer ID"
    });
  }

  if (typeof is_active !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "is_active must be true or false"
    });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET is_active = $1,
           updated_at = NOW()
       WHERE id = $2
         AND role = 'customer'
       RETURNING id, full_name, email, is_active, updated_at`,
      [is_active, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    return res.json({
      success: true,
      message: is_active
        ? "Customer account activated successfully"
        : "Customer account deactivated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin update customer status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update customer status"
    });
  }
}
