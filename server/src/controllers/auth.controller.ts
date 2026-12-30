import { findUserById, updatePassword, verifyCredentials } from "../services/auth.service.js";
import {
  createSession,
  deleteAllSessions,
  deleteSession,
  rotateSession,
} from "../services/session.service.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";
import { clearAuthCookies, setAuthCookies } from "../utils/cookies.js";
import { signAccessToken } from "../utils/tokens.js";
import { changePasswordSchema, loginSchema } from "../validators/auth.schema.js";

export const login = catchAsync(async (req, res) => {
  const user = await verifyCredentials(loginSchema.parse(req.body));
  const refreshToken = await createSession(user.id);

  setAuthCookies(res, signAccessToken(user.id, user.role), refreshToken);
  res.json({ user });
});

export const refresh = catchAsync(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw new AppError(401, "Not authenticated");

  const { userId, refreshToken } = await rotateSession(token);
  const user = await findUserById(userId);

  setAuthCookies(res, signAccessToken(user.id, user.role), refreshToken);
  res.json({ user });
});

export const logout = catchAsync(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) await deleteSession(token);

  clearAuthCookies(res);
  res.status(204).end();
});

export const logoutAll = catchAsync(async (req, res) => {
  await deleteAllSessions(req.user!.id);

  clearAuthCookies(res);
  res.status(204).end();
});

export const changePassword = catchAsync(async (req, res) => {
  const { id, role } = req.user!;

  await updatePassword(id, changePasswordSchema.parse(req.body));
  const refreshToken = await createSession(id);

  setAuthCookies(res, signAccessToken(id, role), refreshToken);
  res.json({ message: "Password changed" });
});

export const me = catchAsync(async (req, res) => {
  const user = await findUserById(req.user!.id);
  res.json({ user });
});