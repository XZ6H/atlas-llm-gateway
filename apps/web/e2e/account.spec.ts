import { expect, test } from "@playwright/test"

// Unique email per run so re-runs against a persistent DB don't collide.
function uniqueEmail() {
  return `e2e+${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`
}

test.describe("Account + dashboard", () => {
  test("sign up lands on the dashboard and shows the empty state", async ({ page }) => {
    await page.goto("/signup")
    await page.getByLabel("Email").fill(uniqueEmail())
    await page.getByLabel("Password").fill("supersecret123")
    await page.getByRole("button", { name: /create account/i }).click()

    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()
    await expect(page.getByText(/spend this month/i)).toBeVisible()
  })

  test("can create an Atlas API key and see it once", async ({ page }) => {
    await page.goto("/signup")
    await page.getByLabel("Email").fill(uniqueEmail())
    await page.getByLabel("Password").fill("supersecret123")
    await page.getByRole("button", { name: /create account/i }).click()
    // confirm the session landed before navigating, so /keys doesn't bounce to /login
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible()

    await page.goto("/keys")
    await expect(page.getByRole("heading", { name: "API Keys" })).toBeVisible()
    await page
      .getByTestId("create-key-form")
      .getByRole("button", { name: /create key/i })
      .click()
    await expect(page.getByText(/copy your key now/i)).toBeVisible()
    // the freshly-created key is shown once in a <code> banner
    await expect(page.locator("code", { hasText: /atlas_sk_/ })).toBeVisible()
  })

  test("unauthenticated dashboard access redirects to login", async ({ page }) => {
    await page.context().clearCookies()
    await page.goto("/dashboard")
    await expect(page).toHaveURL(/\/login/)
  })
})

test.describe("Account — mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("signup form renders and submits on mobile", async ({ page }) => {
    await page.goto("/signup")
    await page.getByLabel("Email").fill(uniqueEmail())
    await page.getByLabel("Password").fill("supersecret123")
    await page.getByRole("button", { name: /create account/i }).click()
    await expect(page).toHaveURL(/\/dashboard/)
  })
})
