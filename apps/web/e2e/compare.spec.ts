import { expect, test } from "@playwright/test"

test.describe("Compare", () => {
  test("renders the picker form", async ({ page }) => {
    await page.goto("/compare")
    await expect(page.getByTestId("compare-form")).toBeVisible()
    await expect(page.getByText(/pick two models/i)).toBeVisible()
  })

  test("selecting two models renders the head-to-head table", async ({ page }) => {
    await page.goto("/compare")
    const selects = page.getByTestId("compare-form").locator("select")

    // Pick the first two distinct options (index 0 is the "Select…" placeholder)
    await selects.nth(0).selectOption({ index: 1 })
    await selects.nth(1).selectOption({ index: 2 })
    await page.getByRole("button", { name: /compare/i }).click()

    await expect(page.getByTestId("compare-table")).toBeVisible()
    await expect(page.getByText(/input \$\/mtok/i)).toBeVisible()
    await expect(page.getByText(/context window/i)).toBeVisible()
  })
})

test.describe("Compare — mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("compare table renders on mobile", async ({ page }) => {
    await page.goto("/compare")
    const selects = page.getByTestId("compare-form").locator("select")
    await selects.nth(0).selectOption({ index: 1 })
    await selects.nth(1).selectOption({ index: 2 })
    await page.getByRole("button", { name: /compare/i }).click()
    await expect(page.getByTestId("compare-table")).toBeVisible()
  })
})
