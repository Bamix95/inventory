import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";
import { sendInviteEmail } from "../src/services/email.service.js";
import app from "../src/app.js";

vi.mock("../src/services/email.service.js", () => ({
  sendInviteEmail: vi.fn(),
  sendResetEmail: vi.fn(),
}));

const staff = { name: "Ada", email: "ada@test.com" };

const inviteStaff = async () => {
  await createAdmin();
  const admin = await loginAs("admin@test.com");
  const res = await admin.post("/api/users").send(staff).expect(201);
  const token = vi.mocked(sendInviteEmail).mock.calls[0]![2];

  return { admin, token, id: res.body.user.id as string };
};

const acceptInvite = (token: string) =>
  request(app).post("/api/auth/accept-invite").send({ token, password: PASSWORD });

describe("staff management", () => {
  it("blocks login until the invite is accepted", async () => {
    const { token } = await inviteStaff();

    await request(app)
      .post("/api/auth/login")
      .send({ email: staff.email, password: "dummy-password" })
      .expect(401);

    await acceptInvite(token).expect(200);
    await loginAs(staff.email);
  });

  it("accepts an invite only once", async () => {
    const { token } = await inviteStaff();

    await acceptInvite(token).expect(200);
    await acceptInvite(token).expect(400);
  });

  it("stops staff from managing users", async () => {
    const { token } = await inviteStaff();
    await acceptInvite(token).expect(200);

    const agent = await loginAs(staff.email);
    await agent.get("/api/users").expect(403);
  });

  it("stops a deactivated user from logging in", async () => {
    const { admin, token, id } = await inviteStaff();
    await acceptInvite(token).expect(200);

    await admin.patch(`/api/users/${id}`).send({ isActive: false }).expect(200);

    await request(app)
      .post("/api/auth/login")
      .send({ email: staff.email, password: PASSWORD })
      .expect(401);
  });
});