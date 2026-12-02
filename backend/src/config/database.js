import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error.message);
});

export async function testDatabase() {
  const result = await pool.query(
    "SELECT current_database(), current_user, NOW() AS connected_at"
  );

  console.log("PostgreSQL connected successfully:");
  console.log(result.rows[0]);
}

export default pool;
