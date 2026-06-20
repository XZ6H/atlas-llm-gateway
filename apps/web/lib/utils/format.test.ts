import { describe, expect, it } from "vitest"
import { formatContext, formatDate, formatPrice } from "./format"

describe("formatPrice", () => {
  it("renders whole-dollar prices without decimals", () => {
    expect(formatPrice(15)).toBe("$15")
    expect(formatPrice(75)).toBe("$75")
  })

  it("renders fractional prices with up-to-2 decimals", () => {
    expect(formatPrice(0.25)).toBe("$0.25")
    expect(formatPrice(2.5)).toBe("$2.50")
    expect(formatPrice(0.1)).toBe("$0.10")
  })

  it("accepts numeric strings from the DB", () => {
    expect(formatPrice("15.0000")).toBe("$15")
    expect(formatPrice("0.2500")).toBe("$0.25")
  })
})

describe("formatContext", () => {
  it("renders thousands as K and millions as M", () => {
    expect(formatContext(128000)).toBe("128K")
    expect(formatContext(200000)).toBe("200K")
    expect(formatContext(1000000)).toBe("1M")
    expect(formatContext(2000000)).toBe("2M")
  })

  it("renders small values raw and null as em dash", () => {
    expect(formatContext(512)).toBe("512")
    expect(formatContext(null)).toBe("—")
  })
})

describe("formatDate", () => {
  it("renders an ISO date as a compact human date", () => {
    expect(formatDate("2026-01-15")).toBe("Jan 15, 2026")
  })

  it("renders null as em dash", () => {
    expect(formatDate(null)).toBe("—")
  })
})
