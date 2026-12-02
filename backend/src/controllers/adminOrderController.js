import pool from "../config/database.js";

const allowedTransitions = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: []
};

export async function getAllOrders(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o.user_id,
        u.full_name AS customer_name,
        u.email AS customer_email,
        u.phone AS customer_phone,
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
      INNER JOIN users u ON u.id = o.user_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      GROUP BY o.id, u.id
      ORDER BY o.created_at DESC
    `);

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("Admin get all orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve orders"
    });
  }
}

export async function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;

  if (!/^\d+$/.test(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID"
    });
  }

  if (typeof status !== "string" ||
      !Object.prototype.hasOwnProperty.call(allowedTransitions, status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order status"
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `SELECT id, status
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (orderResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    const currentStatus = orderResult.rows[0].status;
    const validNextStatuses = allowedTransitions[currentStatus] || [];

    if (!validNextStatuses.includes(status)) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: `Cannot change order from '${currentStatus}' to '${status}'`,
        allowedStatuses: validNextStatuses
      });
    }

    const updatedResult = await client.query(
      `UPDATE orders
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING id, status, updated_at`,
      [status, id]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Order status updated successfully",
      data: updatedResult.rows[0]
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error("Admin update order status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status"
    });
  } finally {
    client.release();
  }
}
