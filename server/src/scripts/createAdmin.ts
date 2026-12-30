import { pool } from "../db/db.js";
import { createAdminUser } from "../services/user.service.js";
import { createAdminSchema } from "../validators/user.schema.js";

try {
  const input = createAdminSchema.parse({
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });

  const admin = await createAdminUser(input);
  console.log(`Admin created: ${admin.email}`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}