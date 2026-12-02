import pool from "../config/database.js";

function validId(id) {
  return typeof id === "string" && /^[1-9]\d*$/.test(id);
}

const allowedFields = [
  "restaurant_id", "category_id", "name", "description",
  "price", "image_url", "is_vegetarian", "calories",
  "preparation_time"
];

function validateFood(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "A valid request body is required";
  }

  const unsupported = Object.keys(body).find(
    key => !allowedFields.includes(key)
  );

  if (unsupported) return `Unsupported field: ${unsupported}`;

  if (!partial) {
    for (const field of ["restaurant_id", "category_id", "name", "price"]) {
      if (!(field in body)) return `${field} is required`;
    }
  }

  if (partial && Object.keys(body).length === 0) {
    return "At least one field must be provided";
  }

  for (const field of ["restaurant_id", "category_id"]) {
    if (field in body &&
        (!Number.isInteger(Number(body[field])) || Number(body[field]) < 1)) {
      return `${field} must be a positive integer`;
    }
  }

  if ("name" in body &&
      (typeof body.name !== "string" || !body.name.trim())) {
    return "Food name must be a non-empty string";
  }

  for (const field of ["description", "image_url"]) {
    if (field in body && body[field] !== null &&
        typeof body[field] !== "string") {
      return `${field} must be a string or null`;
    }
  }

  if ("price" in body &&
      (!Number.isFinite(Number(body.price)) || Number(body.price) <= 0)) {
    return "Price must be a positive number";
  }

  if ("is_vegetarian" in body &&
      typeof body.is_vegetarian !== "boolean") {
    return "is_vegetarian must be true or false";
  }

  for (const field of ["calories", "preparation_time"]) {
    if (field in body && body[field] !== null &&
        (!Number.isInteger(Number(body[field])) || Number(body[field]) < 0)) {
      return `${field} must be a non-negative integer or null`;
    }
  }

  return null;
}

async function validateReferences(body) {
  if ("restaurant_id" in body) {
    const result = await pool.query(
      "SELECT id FROM restaurants WHERE id = $1",
      [body.restaurant_id]
    );
    if (!result.rowCount) return "Restaurant not found";
  }

  if ("category_id" in body) {
    const result = await pool.query(
      "SELECT id FROM categories WHERE id = $1",
      [body.category_id]
    );
    if (!result.rowCount) return "Food category not found";
  }

  return null;
}

// GET /api/admin/foods/options
export async function getAdminFoodOptions(req, res) {
  try {
    const [restaurants, categories] = await Promise.all([
      pool.query(
        "SELECT id, name, is_active FROM restaurants ORDER BY name"
      ),
      pool.query(
        "SELECT id, name FROM categories ORDER BY name"
      )
    ]);

    return res.json({
      success: true,
      data: {
        restaurants: restaurants.rows,
        categories: categories.rows
      }
    });
  } catch (error) {
    console.error("Admin food options error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve food form options"
    });
  }
}

// GET /api/admin/foods
export async function getAllAdminFoods(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];

    const search = String(req.query.search || "").trim();

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(f.name ILIKE $${values.length} OR COALESCE(f.description,'') ILIKE $${values.length} OR r.name ILIKE $${values.length} OR c.name ILIKE $${values.length})`
      );
    }

    for (const field of ["restaurant_id", "category_id"]) {
      if (req.query[field]) {
        if (!validId(String(req.query[field]))) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field}`
          });
        }
        values.push(Number(req.query[field]));
        conditions.push(`f.${field} = $${values.length}`);
      }
    }

    if (req.query.is_available === "true") {
      conditions.push("f.is_available = TRUE");
    } else if (req.query.is_available === "false") {
      conditions.push("f.is_available = FALSE");
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const count = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM food_items f
       LEFT JOIN restaurants r ON r.id = f.restaurant_id
       LEFT JOIN categories c ON c.id = f.category_id
       ${where}`,
      values
    );

    const result = await pool.query(
      `SELECT f.id, f.restaurant_id, r.name AS restaurant,
              f.category_id, c.name AS category,
              f.name, f.description, f.price, f.image_url,
              f.is_vegetarian, f.is_available,
              f.calories, f.preparation_time, f.created_at
       FROM food_items f
       LEFT JOIN restaurants r ON r.id = f.restaurant_id
       LEFT JOIN categories c ON c.id = f.category_id
       ${where}
       ORDER BY f.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    const total = count.rows[0].total;

    return res.json({
      success: true,
      data: result.rows,
      pagination: {
        page, limit, total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Admin get foods error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve food items"
    });
  }
}

// GET /api/admin/foods/:id
export async function getAdminFoodById(req, res) {
  if (!validId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid food ID" });
  }

  try {
    const result = await pool.query(
      `SELECT f.*, r.name AS restaurant, c.name AS category
       FROM food_items f
       LEFT JOIN restaurants r ON r.id = f.restaurant_id
       LEFT JOIN categories c ON c.id = f.category_id
       WHERE f.id = $1`,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ success: false, message: "Food item not found" });
    }

    return res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Admin get food error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to retrieve food item" });
  }
}

// POST /api/admin/foods
export async function createAdminFood(req, res) {
  const validationError = validateFood(req.body);

  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  try {
    const referenceError = await validateReferences(req.body);

    if (referenceError) {
      return res.status(400).json({ success: false, message: referenceError });
    }

    const {
      restaurant_id, category_id, name, description = null,
      price, image_url = null, is_vegetarian = false,
      calories = null, preparation_time = null
    } = req.body;

    const result = await pool.query(
      `INSERT INTO food_items (
         restaurant_id, category_id, name, description, price,
         image_url, is_vegetarian, is_available, calories, preparation_time
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,$8,$9)
       RETURNING *`,
      [
        restaurant_id, category_id, name.trim(), description,
        price, image_url, is_vegetarian, calories, preparation_time
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Food item created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin create food error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to create food item" });
  }
}

// PUT /api/admin/foods/:id
export async function updateAdminFood(req, res) {
  if (!validId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid food ID" });
  }

  const validationError = validateFood(req.body, true);

  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  try {
    const referenceError = await validateReferences(req.body);

    if (referenceError) {
      return res.status(400).json({ success: false, message: referenceError });
    }

    const keys = Object.keys(req.body);
    const values = keys.map(key =>
      key === "name" && typeof req.body[key] === "string"
        ? req.body[key].trim()
        : req.body[key]
    );

    const assignments = keys.map((key, index) => `${key} = $${index + 1}`);
    values.push(req.params.id);

    const result = await pool.query(
      `UPDATE food_items
       SET ${assignments.join(", ")}
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    if (!result.rowCount) {
      return res.status(404).json({ success: false, message: "Food item not found" });
    }

    return res.json({
      success: true,
      message: "Food item updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin update food error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update food item" });
  }
}

// PATCH /api/admin/foods/:id/status
export async function updateAdminFoodStatus(req, res) {
  if (!validId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid food ID" });
  }

  if (typeof req.body?.is_available !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "is_available must be true or false"
    });
  }

  try {
    const result = await pool.query(
      `UPDATE food_items SET is_available = $1
       WHERE id = $2 RETURNING *`,
      [req.body.is_available, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ success: false, message: "Food item not found" });
    }

    return res.json({
      success: true,
      message: "Food availability updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin food status error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update food availability"
    });
  }
}

// DELETE /api/admin/foods/:id
export async function deleteAdminFood(req, res) {
  if (!validId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid food ID" });
  }

  try {
    const result = await pool.query(
      "DELETE FROM food_items WHERE id = $1 RETURNING id, name",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({ success: false, message: "Food item not found" });
    }

    return res.json({
      success: true,
      message: "Food item deleted successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Admin delete food error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete food item"
    });
  }
}
