import pool from "../config/database.js";

export async function getAllFoods(req, res) {
  try {
    const { search, category, restaurant, vegetarian } = req.query;

    const conditions = ["f.is_available = TRUE"];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(f.name ILIKE $${values.length} OR f.description ILIKE $${values.length})`
      );
    }

    if (category) {
      values.push(category);
      conditions.push(`c.name ILIKE $${values.length}`);
    }

    if (restaurant) {
      values.push(restaurant);
      conditions.push(`r.name ILIKE $${values.length}`);
    }

    if (vegetarian === "true") {
      conditions.push("f.is_vegetarian = TRUE");
    } else if (vegetarian === "false") {
      conditions.push("f.is_vegetarian = FALSE");
    }

    const query = `
      SELECT
        f.id,
        f.name,
        f.description,
        f.price,
        f.image_url,
        f.is_vegetarian,
        f.calories,
        f.preparation_time,
        c.name AS category,
        r.id AS restaurant_id,
        r.name AS restaurant,
        r.rating AS restaurant_rating,
        r.delivery_time
      FROM food_items f
      JOIN categories c ON c.id = f.category_id
      JOIN restaurants r ON r.id = f.restaurant_id
      WHERE ${conditions.join(" AND ")}
      ORDER BY f.id
    `;

    const result = await pool.query(query, values);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("Get foods error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve food items"
    });
  }
}

export async function getFoodById(req, res) {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid food ID"
      });
    }

    const result = await pool.query(
      `SELECT
        f.*,
        c.name AS category,
        r.name AS restaurant,
        r.rating AS restaurant_rating,
        r.delivery_time
       FROM food_items f
       JOIN categories c ON c.id = f.category_id
       JOIN restaurants r ON r.id = f.restaurant_id
       WHERE f.id = $1 AND f.is_available = TRUE`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Food item not found"
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Get food by ID error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve food item"
    });
  }
}
