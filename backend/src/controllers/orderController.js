import pool from "../config/database.js";

const DELIVERY_FEE = "30.00";

function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return "Provide between 1 and 50 food items";
  }

  for (const item of items) {
    if (
      !Number.isSafeInteger(Number(item.food_item_id)) ||
      Number(item.food_item_id) <= 0 ||
      !Number.isSafeInteger(Number(item.quantity)) ||
      Number(item.quantity) <= 0 ||
      Number(item.quantity) > 99
    ) {
      return "Each item must have a valid food_item_id and quantity between 1 and 99";
    }
  }

  return null;
}

export async function createOrder(req, res) {
  const client = await pool.connect();

  try {
    const { items, delivery_address } = req.body;

    if (
      typeof delivery_address !== "string" ||
      delivery_address.trim().length < 5 ||
      delivery_address.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a delivery address between 5 and 1000 characters"
      });
    }

    const validationError = validateItems(items);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    // Combine duplicate food IDs before calculating the order.
    const quantities = new Map();

    for (const item of items) {
      const foodId = Number(item.food_item_id);
      const quantity = Number(item.quantity);
      const combined = (quantities.get(foodId) || 0) + quantity;

      if (combined > 99) {
        return res.status(400).json({
          success: false,
          message: "Maximum quantity for each food item is 99"
        });
      }

      quantities.set(foodId, combined);
    }

    const foodIds = [...quantities.keys()];
    const itemQuantities = foodIds.map((id) => quantities.get(id));

    await client.query("BEGIN");

    // Lock the selected food rows while the order is being created.
    const foodResult = await client.query(
      `SELECT id, name, price, is_available
       FROM food_items
       WHERE id = ANY($1::integer[])
         AND is_available = TRUE
       FOR SHARE`,
      [foodIds]
    );

    if (foodResult.rows.length !== foodIds.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "One or more selected food items do not exist or are unavailable"
      });
    }

    const foodsById = new Map(
      foodResult.rows.map((food) => [Number(food.id), food])
    );

    // Let PostgreSQL perform exact decimal arithmetic for the subtotal.
    const subtotalResult = await client.query(
      `SELECT COALESCE(SUM(f.price * requested.quantity), 0)::numeric(12,2)
         AS subtotal
       FROM unnest($1::integer[], $2::integer[])
         AS requested(food_item_id, quantity)
       JOIN food_items f ON f.id = requested.food_item_id
       WHERE f.is_available = TRUE`,
      [foodIds, itemQuantities]
    );

    const subtotal = subtotalResult.rows[0].subtotal;

    const orderResult = await client.query(
      `INSERT INTO orders
        (user_id, delivery_address, subtotal, delivery_fee, total_amount)
       VALUES (
         $1,
         $2,
         $3::numeric,
         $4::numeric,
         ($3::numeric + $4::numeric)::numeric(12,2)
       )
       RETURNING id, user_id, delivery_address, subtotal,
                 delivery_fee, total_amount, status, created_at`,
      [
        req.user.id,
        delivery_address.trim(),
        subtotal,
        DELIVERY_FEE
      ]
    );

    const order = orderResult.rows[0];

    for (let index = 0; index < foodIds.length; index++) {
      const food = foodsById.get(foodIds[index]);
      const quantity = itemQuantities[index];

      await client.query(
        `INSERT INTO order_items
          (order_id, food_item_id, food_name, quantity, unit_price, line_total)
         VALUES (
           $1, $2, $3, $4::integer, $5::numeric,
             ($5::numeric * $4::integer)::numeric(12,2)
         )`,
        [
          order.id,
          food.id,
          food.name,
          quantity,
          food.price
        ]
      );
    }

    await client.query("COMMIT");

    const savedItems = await pool.query(
      `SELECT id, food_item_id, food_name, quantity,
              unit_price, line_total
       FROM order_items
       WHERE order_id = $1
       ORDER BY id`,
      [order.id]
    );

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: {
        ...order,
        items: savedItems.rows
      }
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error("========== CREATE ORDER ERROR ==========");
    console.error("MESSAGE:", error.message);
    console.error("CODE:", error.code || "N/A");
    console.error("DETAIL:", error.detail || "N/A");
    console.error("STACK:", error.stack);
    console.error("========================================");

    return res.status(500).json({
      success: false,
      message: "Unable to place your order"
    });
  } finally {
    client.release();
  }
}

export async function getMyOrders(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         o.id,
         o.delivery_address,
         o.subtotal,
         o.delivery_fee,
         o.total_amount,
         o.status,
         o.created_at,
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
      [req.user.id]
    );

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("Get my orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your orders"
    });
  }
}

export async function getOrderById(req, res) {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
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
       WHERE o.id = $1 AND o.user_id = $2
       GROUP BY o.id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    return res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Get order by ID error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve this order"
    });
  }
}
