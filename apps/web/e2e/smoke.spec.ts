import { test, expect } from "@playwright/test";

test.describe("ViralLens Document Chat smoke", () => {
  test("landing page renders brand and CTA", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /chat with your documents/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /start free/i })).toBeVisible();
  });

  test("signup page validates form fields", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: /create your account/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
  });
});
