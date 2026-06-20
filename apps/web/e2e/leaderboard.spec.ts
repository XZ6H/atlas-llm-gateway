import { expect, test } from "@playwright/test"

test.describe("Leaderboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/leaderboard")
  })

  test("renders the ranked table with pricing columns", async ({ page }) => {
    await expect(page.getByTestId("leaderboard-table")).toBeVisible()
    await expect(page.getByText(/in \/mtok/i).first()).toBeVisible()
  })

  test("sort tabs switch the ranking", async ({ page }) => {
    await page.getByRole("link", { name: /largest context/i }).click()
    await expect(page).toHaveURL(/sort=contextWindow/)
    await expect(page.getByTestId("leaderboard-table")).toBeVisible()
  })

  test("model links navigate to the profile", async ({ page }) => {
    const link = page.getByTestId("leaderboard-table").locator("a[href^='/models/']").first()
    await link.click()
    await expect(page.getByTestId("spec-sheet")).toBeVisible()
  })
})

test.describe("Leaderboard — mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("table renders on mobile", async ({ page }) => {
    await page.goto("/leaderboard")
    await expect(page.getByTestId("leaderboard-table")).toBeVisible()
  })
})
