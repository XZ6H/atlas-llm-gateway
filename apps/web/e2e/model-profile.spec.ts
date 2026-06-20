import { expect, test } from "@playwright/test"

// Uses the seeded dev DB — navigates from the browse page to whichever
// profile is first, so the test does not hardcode a slug.
test.describe("Model profile", () => {
  test("profile loads with all sections visible", async ({ page }) => {
    await page.goto("/models")
    const firstCard = page.locator("a[href^='/models/']").first()
    await expect(firstCard).toBeVisible()
    await firstCard.click()

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.getByTestId("spec-sheet")).toBeVisible()
    await expect(page.getByTestId("pricing-section")).toBeVisible()
    await expect(page.getByTestId("benchmarks-section")).toBeVisible()
  })

  test("unknown slug shows the not-found page", async ({ page }) => {
    await page.goto("/models/definitely-not-a-model")
    await expect(page.getByText(/not found/i)).toBeVisible()
  })
})

test.describe("Model profile — mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("spec sheet and pricing render on mobile", async ({ page }) => {
    await page.goto("/models")
    await page.locator("a[href^='/models/']").first().click()
    await expect(page.getByTestId("spec-sheet")).toBeVisible()
    await expect(page.getByTestId("pricing-section")).toBeVisible()
  })
})
