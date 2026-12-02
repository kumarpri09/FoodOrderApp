import pool from "../config/database.js";

export async function getRestaurants(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        r.id,
        r.name,
        r.description,
        r.address,
        r.image_url,
        r.rating,
        r.delivery_time,
        COUNT(f.id)::INTEGER AS food_count
      FROM restaurants r
      LEFT JOIN food_items f
        ON f.restaurant_id = r.id
        AND f.is_available = TRUE
      WHERE r.is_active = TRUE
      GROUP BY r.id
      ORDER BY r.id
    `);

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("Get restaurants error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve restaurants"
    });
  }
}
