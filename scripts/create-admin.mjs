// Idempotent admin provisioning: creates or updates the admin user via env vars.
// Run: npm run admin:create   (requires DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD)
import "dotenv/config";
import pg from "pg";
import bcrypt from "bcryptjs";

const url = process.env.DATABASE_URL?.trim();
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!url) throw new Error("DATABASE_URL is required (see .env.example)");
if (!email || !password) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must both be set");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("ADMIN_EMAIL must be a valid email address");
if (password.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");

const pool = new pg.Pool({ connectionString: url });

try {
  const existing = await pool.query("select id from admin_users where email = $1", [email]);
  const passwordHash = await bcrypt.hash(password, 12);
  if (existing.rowCount) {
    await pool.query("update admin_users set password_hash = $1 where email = $2", [passwordHash, email]);
    console.log(`Updated admin user: ${email}`);
  } else {
    await pool.query("insert into admin_users (email, password_hash) values ($1, $2)", [email, passwordHash]);
    console.log(`Created admin user: ${email}`);
  }
} finally {
  await pool.end();
}
