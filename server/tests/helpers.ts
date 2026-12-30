import request from "supertest";
import { createAdminUser } from "../src/services/user.service.js";
import app from "../src/app.js";


export const PASSWORD = "password123";

export const createAdmin = () =>
  createAdminUser({ name: "Admin", email: "admin@test.com", password: PASSWORD });

export const loginAs = async (email: string, password = PASSWORD) => {
  const agent = request.agent(app); // keeps cookies between requests
  await agent.post("/api/auth/login").send({ email, password }).expect(200);
  return agent;
};