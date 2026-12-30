import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";
import app from "../src/app.js";
import { sendResetEmail } from "../src/services/email.service.js";

vi.mock("../src/services/email.service.js", () => ({
  sendInviteEmail: vi.fn(),
  sendResetEmail: vi.fn(),
}));

const credentials = { email: "admin@test.com", password: PASSWORD };

describe("auth", () => {
  it("logs in and returns the current user", async () => {
    await createAdmin();
    const agent = await loginAs(credentials.email);

    const res = await agent.get("/api/auth/me").expect(200);

    expect(res.body.user.email).toBe(credentials.email);
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it("rejects a wrong password", async () => {
    await createAdmin();

    await request(app)
      .post("/api/auth/login")
      .send({ ...credentials, password: "wrong-password" })
      .expect(401);
  });

  it("rejects requests without a token", async () => {
    await request(app).get("/api/auth/me").expect(401);
  });

  it("accepts a refresh token only once", async () => {
    await createAdmin();
    const login = await request(app).post("/api/auth/login").send(credentials).expect(200);
    const cookies = login.headers["set-cookie"] as unknown as string[];
    const cookie = cookies.find((value) => value.startsWith("refreshToken="))!.split(";")[0]!;

    await request(app).post("/api/auth/refresh").set("Cookie", cookie).expect(200);
    await request(app).post("/api/auth/refresh").set("Cookie", cookie).expect(401);
  });

  it("ends the session on logout", async () => {
    await createAdmin();
    const agent = await loginAs(credentials.email);

    await agent.post("/api/auth/logout").expect(204);
    await agent.get("/api/auth/me").expect(401);
  });

  it("ends other sessions when the password changes", async () => {
    await createAdmin();
    const first = await loginAs(credentials.email);
    const second = await loginAs(credentials.email);

    await first
      .patch("/api/auth/password")
      .send({ currentPassword: PASSWORD, newPassword: "newpassword456" })
      .expect(200);

    await second.post("/api/auth/refresh").expect(401);
    await loginAs(credentials.email, "newpassword456");
  });

  it("resets a password with a one-time link", async () => {
    await createAdmin();

    await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: credentials.email })
      .expect(200);

    await vi.waitFor(() => expect(sendResetEmail).toHaveBeenCalled(), { timeout: 10_000 });
    const token = vi.mocked(sendResetEmail).mock.calls[0]![2];
    const body = { token, password: "newpassword456" };

    await request(app).post("/api/auth/reset-password").send(body).expect(200);
    await request(app).post("/api/auth/reset-password").send(body).expect(400);
    await loginAs(credentials.email, "newpassword456");
  });
});