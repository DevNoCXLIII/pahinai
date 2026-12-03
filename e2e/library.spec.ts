import assert from "node:assert/strict";
import { expect, test } from "@playwright/test";
import { addDays } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { calculateDueAt, LIBRARY_TIME_ZONE } from "../src/domain/borrowing";
import { formatDate } from "../src/lib/format";

const demoPassword = "PahinaiDemo!2026";
const studentNumber = "2025-0093";
const studentName = "Hugo Mendoza";
const bookTitle = "One Hundred Years of Solitude";
const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL ?? "admin@pahinai.test";
const adminPassword =
  process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "PahinaiAdmin!2026";

test.describe.configure({ mode: "serial" });

test("librarian checks out, renews, and returns a copy", async ({ page }) => {
  await page.goto("/login");
  await page.fill("#identifier", "mara.reyes@pahinai.test");
  await page.fill("#password", demoPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/staff$/, { timeout: 15_000 });
  await expect(
    page.getByRole("heading", { name: "Circulation desk" }),
  ).toBeVisible();

  await page.goto("/staff/catalog?q=One+Hundred+Years");
  await page.getByRole("link", { name: bookTitle }).click();
  await expect(page.getByRole("heading", { name: bookTitle })).toBeVisible();

  const copyCode = (
    await page
      .locator("table tbody tr")
      .first()
      .locator("td")
      .first()
      .innerText()
  ).trim();
  expect(copyCode).toMatch(/^PAH-\d{6}$/);

  await page.goto("/staff/circulation");
  await page.fill("#copyCode", copyCode);
  await page.fill("#studentNumber", studentNumber);
  const defaultDueAt = calculateDueAt(new Date());
  const dueDate = page.getByLabel("Due date", { exact: true });
  await expect(dueDate).toHaveValue(
    formatInTimeZone(defaultDueAt, LIBRARY_TIME_ZONE, "yyyy-MM-dd"),
  );
  const customDueAt = addDays(defaultDueAt, 3);
  await dueDate.fill(
    formatInTimeZone(customDueAt, LIBRARY_TIME_ZONE, "yyyy-MM-dd"),
  );
  await page.getByRole("button", { name: "Check out" }).click();
  await expect(page).toHaveURL(/notice=checked-out/);
  await expect(page.getByText(`Checked out to ${studentName}`)).toContainText(
    `Due ${formatDate(customDueAt)}`,
  );

  await page.getByRole("link", { name: "Open loan record" }).click();
  await expect(page.getByRole("heading", { name: bookTitle })).toBeVisible();
  await page.getByRole("button", { name: "Renew once" }).click();
  await expect(
    page.getByText("Loan renewed from the current due date."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark returned" }).click();
  await expect(
    page.getByText("Copy returned. It is available on the shelf again."),
  ).toBeVisible();
});

test("student sees the returned copy in reading history", async ({ page }) => {
  await page.goto("/login");
  await page.fill("#identifier", studentNumber);
  await page.fill("#password", demoPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/catalog$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Catalog" })).toBeVisible();

  await page.getByRole("link", { name: bookTitle }).click();
  await expect(page.getByRole("heading", { name: bookTitle })).toBeVisible();

  await page.getByRole("link", { name: "My loans" }).click();
  await expect(page).toHaveURL(/\/my-loans$/);
  await expect(
    page.getByRole("link", { name: bookTitle }).first(),
  ).toBeVisible();
});

test("librarian finds copies by book title and student name", async ({
  page,
}) => {
  await page.goto("/login");
  await page.fill("#identifier", "mara.reyes@pahinai.test");
  await page.fill("#password", demoPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/staff$/, { timeout: 15_000 });
  await page.goto("/staff/circulation");

  await page.getByLabel("Book title or copy code").fill("years of solitude");
  await page.getByRole("button", { name: bookTitle }).click();
  const availableCopies = page.getByLabel("Available copy");
  const availableCopy = availableCopies
    .getByRole("option", {
      name: /^PAH-\d{6}$/,
    })
    .first();
  await expect(availableCopy).toBeAttached();
  const copyCode = await availableCopy.getAttribute("value");
  assert(copyCode);
  await availableCopies.selectOption(copyCode);

  await page.getByLabel("Student name or number").fill("hugo");
  await page
    .getByRole("button", { name: `${studentName} ${studentNumber}` })
    .click();
  await page.getByRole("button", { name: "Check out", exact: true }).click();
  await expect(page.getByText(`Checked out to ${studentName}`)).toBeVisible();

  const returnSearch = page.getByLabel("Book, copy, or student");
  const bookResult = page.getByRole("button", { name: bookTitle });
  const loanedCopies = page.getByLabel("Copy on loan");
  const loanedCopy = `${copyCode} · ${studentName} · ${studentNumber}`;
  await returnSearch.fill("years of solitude");
  await bookResult.click();
  await expect(
    loanedCopies.getByRole("option", { name: loanedCopy }),
  ).toBeAttached();

  await returnSearch.fill("hugo");
  await bookResult.click();
  await loanedCopies.selectOption({ label: loanedCopy });
  await page.getByRole("button", { name: "Return copy" }).click();
  await expect(page.getByText(`${copyCode} returned.`)).toBeVisible();
  await expect(returnSearch).toHaveValue("");
});

test("admin opens an account by clicking its row", async ({ page }) => {
  await page.goto("/login");
  await page.fill("#identifier", adminEmail);
  await page.fill("#password", adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Accounts" })).toBeVisible();
  const row = page
    .getByRole("row")
    .filter({ hasText: "mara.reyes@pahinai.test" });
  const accountPath = await row.getByRole("link").getAttribute("href");
  assert(accountPath);
  await row.click();
  await expect(page).toHaveURL(accountPath);
});

test("student header keeps its account controls and navigation on two rows on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/login");
  await page.fill("#identifier", studentNumber);
  await page.fill("#password", demoPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/catalog$/);

  const header = page.getByRole("banner");
  const brand = header.getByRole("link", { name: "Pahinai." });
  const signOut = header.getByRole("button", { name: "Sign out" });
  const theme = header.getByRole("button", { name: "Switch to dark theme" });
  const tabs = header.getByRole("navigation", { name: "Primary" });
  const catalog = tabs.getByRole("link", { name: "Catalog" });
  const loans = tabs.getByRole("link", { name: "My loans" });
  const profile = tabs.getByRole("link", { name: "Profile" });

  const [brandBox, signOutBox, catalogBox, profileBox] = await Promise.all([
    brand.boundingBox(),
    signOut.boundingBox(),
    catalog.boundingBox(),
    profile.boundingBox(),
  ]);
  assert(brandBox && signOutBox && catalogBox && profileBox);
  expect(signOutBox.y).toBeLessThan(brandBox.y + brandBox.height);
  expect(catalogBox.y).toBeGreaterThanOrEqual(signOutBox.y + signOutBox.height);
  expect(profileBox.y).toBe(catalogBox.y);
  expect(profileBox.x + profileBox.width).toBeLessThanOrEqual(320);
  expect(catalogBox.height).toBeGreaterThanOrEqual(44);
  expect(signOutBox.height).toBeGreaterThanOrEqual(44);

  await expect(catalog).toHaveAttribute("aria-current", "page");
  await expect(catalog).not.toHaveCSS(
    "border-bottom-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(loans).toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
  await loans.click();
  await expect(page).toHaveURL(/\/my-loans$/);
  await expect(loans).toHaveAttribute("aria-current", "page");
  await profile.click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(profile).toHaveAttribute("aria-current", "page");
  await theme.click();
  await expect(
    header.getByRole("button", { name: "Switch to light theme" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await signOut.click();
  await expect(page).toHaveURL(/\/login$/);
});
