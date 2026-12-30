import { pool } from "../db/db.js";
import { createUser } from "../services/user.service.js";
import { createUserSchema } from "../validators/user.schema.js";

try {
  const input = createUserSchema.parse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    role: "admin",
  });

  const admin = await createUser(input);
  console.log(`Admin created: ${admin.email}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}