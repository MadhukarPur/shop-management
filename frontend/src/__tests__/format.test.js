import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatQty,
  formatDate,
  formatDateTime,
  statusBadge,
  loyaltyTier,
  roleBadge,
} from "../utils/format";

describe("formatCurrency", () => {
  it("formats a whole number", () => {
    expect(formatCurrency(100)).toBe("₹100.00");
  });

  it("formats a decimal value", () => {
    expect(formatCurrency(1234.5)).toBe("₹1,234.50");
  });

  it("formats zero", () => {
    expect(formatCurrency(0)).toBe("₹0.00");
  });

  it("handles null with default", () => {
    expect(formatCurrency(null)).toBe("₹0.00");
  });

  it("handles undefined with default", () => {
    expect(formatCurrency(undefined)).toBe("₹0.00");
  });

  it("supports custom symbol", () => {
    expect(formatCurrency(50, "$")).toBe("$50.00");
  });

  it("formats large numbers with commas", () => {
    expect(formatCurrency(1000000)).toBe("₹1,000,000.00");
  });

  it("handles string input", () => {
    expect(formatCurrency("250.75")).toBe("₹250.75");
  });
});

describe("formatQty", () => {
  it("trims trailing zeros from decimal", () => {
    expect(formatQty(50.0)).toBe("50");
  });

  it("keeps significant decimals", () => {
    expect(formatQty(1.5)).toBe("1.5");
  });

  it("handles zero", () => {
    expect(formatQty(0)).toBe("0");
  });

  it("handles null", () => {
    expect(formatQty(null)).toBe("0");
  });

  it("handles undefined", () => {
    expect(formatQty(undefined)).toBe("0");
  });

  it("handles string quantities", () => {
    expect(formatQty("2.500")).toBe("2.5");
  });

  it("handles integer quantities", () => {
    expect(formatQty(10)).toBe("10");
  });
});

describe("formatDate", () => {
  it("formats a valid ISO date string", () => {
    const result = formatDate("2024-03-15T00:00:00Z");
    expect(result).toBe("15/03/2024");
  });

  it("returns dash for null", () => {
    expect(formatDate(null)).toBe("-");
  });

  it("returns dash for undefined", () => {
    expect(formatDate(undefined)).toBe("-");
  });

  it("returns dash for invalid date string", () => {
    expect(formatDate("not-a-date")).toBe("-");
  });

  it("supports custom format", () => {
    const result = formatDate("2024-01-05T00:00:00Z", "yyyy/MM/dd");
    expect(result).toBe("2024/01/05");
  });
});

describe("formatDateTime", () => {
  it("includes time in output", () => {
    const result = formatDateTime("2024-03-15T10:30:00Z");
    expect(result).toMatch(/15\/03\/2024/);
  });

  it("returns dash for null", () => {
    expect(formatDateTime(null)).toBe("-");
  });
});

describe("statusBadge", () => {
  it("returns green for PAID", () => {
    expect(statusBadge("PAID")).toBe("badge-green");
  });

  it("returns amber for PARTIAL", () => {
    expect(statusBadge("PARTIAL")).toBe("badge-amber");
  });

  it("returns red for CANCELLED", () => {
    expect(statusBadge("CANCELLED")).toBe("badge-red");
  });

  it("returns amber for PENDING", () => {
    expect(statusBadge("PENDING")).toBe("badge-amber");
  });

  it("returns green for SETTLED", () => {
    expect(statusBadge("SETTLED")).toBe("badge-green");
  });

  it("returns gray for unknown status", () => {
    expect(statusBadge("UNKNOWN")).toBe("badge-gray");
  });

  it("returns gray for undefined", () => {
    expect(statusBadge(undefined)).toBe("badge-gray");
  });
});

describe("loyaltyTier", () => {
  it("returns Gold for 5000+ points", () => {
    expect(loyaltyTier(5000).label).toBe("Gold");
    expect(loyaltyTier(10000).label).toBe("Gold");
  });

  it("returns Silver for 1000–4999 points", () => {
    expect(loyaltyTier(1000).label).toBe("Silver");
    expect(loyaltyTier(4999).label).toBe("Silver");
  });

  it("returns Bronze for under 1000 points", () => {
    expect(loyaltyTier(0).label).toBe("Bronze");
    expect(loyaltyTier(999).label).toBe("Bronze");
  });

  it("returns a badge color for each tier", () => {
    expect(loyaltyTier(5000)).toHaveProperty("color");
    expect(loyaltyTier(1000)).toHaveProperty("color");
    expect(loyaltyTier(0)).toHaveProperty("color");
  });
});

describe("roleBadge", () => {
  it("returns violet for ADMIN", () => {
    expect(roleBadge("ADMIN")).toBe("badge-violet");
  });

  it("returns blue for MANAGER", () => {
    expect(roleBadge("MANAGER")).toBe("badge-blue");
  });

  it("returns green for CASHIER", () => {
    expect(roleBadge("CASHIER")).toBe("badge-green");
  });

  it("returns amber for STOREKEEPER", () => {
    expect(roleBadge("STOREKEEPER")).toBe("badge-amber");
  });

  it("returns gray for unknown role", () => {
    expect(roleBadge("UNKNOWN")).toBe("badge-gray");
  });
});
