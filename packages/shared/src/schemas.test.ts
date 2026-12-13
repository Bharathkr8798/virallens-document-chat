import { describe, expect, it } from "vitest";
import { loginSchema, signupSchema, sendMessageSchema } from "./schemas.js";

describe("signupSchema", () => {
  it("accepts a valid payload", () => {
    const result = signupSchema.safeParse({
      email: "user@example.com",
      password: "secret123",
      name: "Ada Lovelace",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short passwords without digits", () => {
    const result = signupSchema.safeParse({
      email: "user@example.com",
      password: "short",
      name: "Ada",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires email and password", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "" }).success).toBe(false);
  });
});

describe("sendMessageSchema", () => {
  it("rejects empty content", () => {
    expect(sendMessageSchema.safeParse({ content: "   " }).success).toBe(false);
  });
});
