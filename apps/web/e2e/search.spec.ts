import { expect, test } from "@playwright/test"

test.describe("Search", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/search")
  })

  test("shows the empty state before typing", async ({ page }) => {
    await expect(page.getByTestId("search-empty")).toBeVisible()
  })

  test("typing a model name returns results and navigates to profile", async ({ page }) => {
    await page.getByRole("searchbox").fill("claude")
    await expect(page.getByTestId("search-results")).toBeVisible()
    const first = page.getByTestId("search-results").locator("a[href^='/models/']").first()
    await expect(first).toBeVisible()
    await first.click()
    await expect(page.getByTestId("spec-sheet")).toBeVisible()
  })

  test("no-match query shows an empty message", async ({ page }) => {
    await page.getByRole("searchbox").fill("zzznomatchzzz")
    await expect(page.getByText(/no results/i)).toBeVisible()
  })
})

test.describe("Search — mobile (375px)", () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test("search input renders and accepts text on mobile", async ({ page }) => {
    await page.goto("/search")
    const box = page.getByRole("searchbox")
    await expect(box).toBeVisible()
    await box.fill("claude")
  })
})
