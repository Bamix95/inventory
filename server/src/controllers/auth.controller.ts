import type { Request, Response } from "express";
import {
  findUserById,
  requestPasswordReset,
  setPasswordWithToken,
  updateName,
  updatePassword,
  verifyCredentials,
} from "../services/auth.service.js";
import {
  createSession,
  deleteAllSessions,
  deleteSession,
  rotateSession,
} from "../services/session.service.js";
import type { Role } from "../types/express.js";
import { AppError } from "../utils/AppError.js";
import { catchAsync } from "../utils/catchAsync.js";
import { getRefreshToken, isMobile } from "../utils/client.js";
import { clearAuthCookies, setAuthCookies } from "../utils/cookies.js";
import { signAccessToken } from "../utils/tokens.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  setPasswordSchema,
  updateProfileSchema,
} from "../validators/auth.schema.js";

const sendSession = (
  req: Request,
  res: Response,
  user: { id: string; role: Role },
  refreshToken: string,
  body: object
) => {
  const accessToken = signAccessToken(user.id, user.role);

  if (isMobile(req)) {
    res.json({ ...body, accessToken, refreshToken });
    return;
  }

  setAuthCookies(res, accessToken, refreshToken);
  res.json(body);
};

export const login = catchAsync(async (req, res) => {
  const user = await verifyCredentials(loginSchema.parse(req.body));
  sendSession(req, res, user, await createSession(user.id), { user });
});

export const refresh = catchAsync(async (req, res) => {
  const token = getRefreshToken(req);
  if (!token) throw new AppError(401, "Not authenticated");

  const { userId, refreshToken } = await rotateSession(token);
  const user = await findUserById(userId);

  sendSession(req, res, user, refreshToken, { user });
});

export const logout = catchAsync(async (req, res) => {
  const token = getRefreshToken(req);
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
  const user = req.user!;

  await updatePassword(user.id, changePasswordSchema.parse(req.body));
  sendSession(req, res, user, await createSession(user.id), { message: "Password changed" });
});

export const forgotPassword = catchAsync(async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body);

  // Not awaited, so response time doesn't reveal whether the email exists
  void requestPasswordReset(email);
  res.json({ message: "If that email has an account, a reset link is on its way" });
});

export const resetPassword = catchAsync(async (req, res) => {
  const { token, password } = setPasswordSchema.parse(req.body);
  await setPasswordWithToken(token, "reset", password);
  res.json({ message: "Password reset. You can now log in." });
});

export const acceptInvite = catchAsync(async (req, res) => {
  const { token, password } = setPasswordSchema.parse(req.body);
  await setPasswordWithToken(token, "invite", password);
  res.json({ message: "Account ready. You can now log in." });
});

export const me = catchAsync(async (req, res) => {
  const user = await findUserById(req.user!.id);
  res.json({ user });
});

export const updateProfile = catchAsync(async (req, res) => {
  const { name } = updateProfileSchema.parse(req.body);
  res.json({ user: await updateName(req.user!.id, name) });
});