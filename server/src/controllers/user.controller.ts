import { createUser, listUsers, updateUser } from "../services/user.service.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";
import { createUserSchema, updateUserSchema, userIdSchema } from "../validators/user.schema.js";

export const getUsers = catchAsync(async (_req, res) => {
  res.json({ users: await listUsers() });
});

export const addUser = catchAsync(async (req, res) => {
  const user = await createUser(createUserSchema.parse(req.body));
  res.status(201).json({ user });
});

export const editUser = catchAsync(async (req, res) => {
  const id = userIdSchema.parse(req.params.id);

  // stops an admin from locking themselves out
  if (id === req.user!.id) {
    throw new AppError(400, "You can't change your own role or status");
  }

  const user = await updateUser(id, updateUserSchema.parse(req.body));
  res.json({ user });
});