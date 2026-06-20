import { expect, test } from "@playwright/test"

test.describe("Homepage (gateway landing)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("renders the gateway hero with primary CTAs", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.getByRole("link", { name: /start free/i }).first()).toBeVisible()
    await expect(page.getByRole("link", { name: /see pricing/i })).toBeVisible()
  })

  test("shows the quickstart code and proof sections", async ({ page }) => {
    await expect(page.getByText(/v1\/logs/)).toBeVisible()
    await expect(page.getByTestId("latest-models")).toBeVisible()
    await expect(page.getByTestId("leaderboard-preview")).toBeVisible()
  })

  test("navigation exposes Pricing and signup", async ({ page }) => {
    const nav = page.getByRole("navigation")
    await expect(nav.getByRole("link", { name: /pricing/i })).toBeVisible()
    await expect(nav.getByRole("link", { name: /sign up/i })).toBeVisible()
  })

  test("page title reflects the gateway product", async ({ page }) => {
    await expect(page).toHaveTitle(/Atlas/i)
  })
})

test.describe("Pricing", () => {
  test("shows Free and Pro with a signup CTA", async ({ page }) => {
    await page.goto("/pricing")
    await expect(page.getByRole("heading", { name: "Pricing" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Free" })).toBeVisible()
    await expect(page.getByRole("heading", { name: /^Pro/ })).toBeVisible()
    await expect(page.getByRole("link", { name: /start free/i }).first()).toBeVisible()
  })
})

test.describe("Homepage — mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("hero and signup CTA render on mobile", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.getByRole("navigation").getByRole("link", { name: /sign up/i })).toBeVisible()
  })
})
