import pool from "../config/database.js";

function isValidId(id) {
  return typeof id === "string" && /^[1-9]\d*$/.test(id);
}

function validateRestaurant(body, partial = false) {
  const allowed = [
    "name",
    "description",
    "address",
    "image_url",
    "rating",
    "delivery_time"
  ];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "A valid request body is required";
  }

  if (!partial && (typeof body.name !== "string" || !body.name.trim())) {
    return "Restaurant name is required";
  }

  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) {
      return `Unsupported field: ${key}`;
    }
  }

  if ("name" in body &&
      (typeof body.name !== "string" || !body.name.trim())) {
    return "Restaurant name must be a non-empty string";
  }

  for (const key of ["description", "address", "image_url", "delivery_time"]) {
    if (key in body && body[key] !== null && typeof body[key] !== "string") {
      return `${key} must be a string or null`;
    }
  }

  if ("rating" in body &&
      body.rating !== null &&
      (!Number.isFinite(Number(body.rating)) ||
       Number(body.rating) < 0 ||
       Number(body.rating) > 5)) {
    return "Rating must be between 0 and 5";
  }

  if (partial && Object.keys(body).length === 0) {
    return "At least one field must be provided";
  }

  return null;
}

// GET /api/admin/restaurants
export async function getAllRestaurants(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const search = String(req.query.search || "").trim();

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM restaurants r
       WHERE $1 = ''
          OR r.name ILIKE $2
          OR COALESCE(r.address, '') ILIKE $2`,
      [search, `%${search}%`]
    );

    const result = await pool.query(
      `SELECT
         r.id,
         r.name,
         r.description,
         r.address,
         r.image_url,
         r.rating,
         r.delivery_time,
         r.is_active,
         r.created_at,
         COUNT(f.id)::int AS total_food_items,
         COUNT(f.id) FILTER (WHERE f.is_available = TRUE)::int
           AS available_food_items
       FROM restaurants r
       LEFT JOIN food_items f ON f.restaurant_id = r.id
       WHERE $1 = ''
          OR r.name ILIKE $2
          OR COALESCE(r.address, '') ILIKE $2
       GROUP BY r.id
       ORDER BY r.id DESC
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
    console.error("Admin get restaurants error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve restaurants"
    });
  }
}

// GET /api/admin/restaurants/:id
export async function getRestaurantById(req, res) {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid restaurant ID"
    });
  }

  try {
    const result = await pool.query(
      `SELECT
         r.id,
         r.name,
         r.description,
         r.address,
         r.image_url,
         r.rating,
         r.delivery_time,
         r.is_active,
         r.created_at,
         COUNT(f.id)::int AS total_food_items,
         COUNT(f.id) FILTER (WHERE f.is_available = TRUE)::int
           AS available_food_items
       FROM restaurants r
       LEFT JOIN food_items f ON f.restaurant_id = r.id
       WHERE r.id = $1
       GROUP BY r.id`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found"
      });
    }

    return res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin get restaurant error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve restaurant"
    });
  }
}

// POST /api/admin/restaurants
export async function createRestaurant(req, res) {
  const validationError = validateRestaurant(req.body);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }

  const {
    name,
    description = null,
    address = null,
    image_url = null,
    rating = 0,
    delivery_time = null
  } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO restaurants
         (name, description, address, image_url, rating, delivery_time)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name.trim(), description, address, image_url, rating ?? 0, delivery_time]
    );

    return res.status(201).json({
      success: true,
      message: "Restaurant created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin create restaurant error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create restaurant"
    });
  }
}

// PUT /api/admin/restaurants/:id
export async function updateRestaurant(req, res) {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid restaurant ID"
    });
  }

  const validationError = validateRestaurant(req.body, true);

  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError
    });
  }

  const fields = [
    "name",
    "description",
    "address",
    "image_url",
    "rating",
    "delivery_time"
  ];

  const updates = fields.filter((field) =>
    Object.prototype.hasOwnProperty.call(req.body, field)
  );

  const values = updates.map((field) =>
    field === "name" ? req.body[field].trim() : req.body[field]
  );

  const setClause = updates
    .map((field, index) => `${field} = $${index + 1}`)
    .join(", ");

  try {
    const result = await pool.query(
      `UPDATE restaurants
       SET ${setClause}
       WHERE id = $${values.length + 1}
       RETURNING *`,
      [...values, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found"
      });
    }

    return res.json({
      success: true,
      message: "Restaurant updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin update restaurant error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update restaurant"
    });
  }
}

// PATCH /api/admin/restaurants/:id/status
export async function updateRestaurantStatus(req, res) {
  const { id } = req.params;
  const { is_active } = req.body || {};

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid restaurant ID"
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
      `UPDATE restaurants
       SET is_active = $1
       WHERE id = $2
       RETURNING id, name, is_active`,
      [is_active, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found"
      });
    }

    return res.json({
      success: true,
      message: is_active
        ? "Restaurant activated successfully"
        : "Restaurant deactivated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin update restaurant status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update restaurant status"
    });
  }
}
