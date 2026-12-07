import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const local = existsSync(".env.local") ? readFileSync(".env.local", "utf8") : "";
const endpoint = process.env.NEXT_PUBLIC_SUPABASE_URL || local.match(/^NEXT_PUBLIC_SUPABASE_URL\s*=\s*["']?(https:\/\/[^\s"']+)/m)?.[1];
const accountId = "11111111-1111-4111-8111-111111111111";

test("Google OAuth requests PKCE and returns to Settings on the current origin", async ({ page }) => {
  test.skip(!endpoint, "A Supabase public URL is required in the app environment.");
  const site = new URL(endpoint!);
  await page.route(`${site.origin}/auth/v1/authorize**`, (route) => route.fulfill({ body: "Mock OAuth" }));
  await page.goto("/settings");
  const redirect = page.waitForRequest((request) => new URL(request.url()).pathname === "/auth/v1/authorize");
  await page.getByRole("button", { name: "Đăng nhập bằng Google" }).click();
  const url = new URL((await redirect).url());
  expect(url.searchParams.get("provider")).toBe("google");
  expect(url.searchParams.get("code_challenge_method")).toBe("s256");
  expect(new URL(url.searchParams.get("redirect_to")!).pathname).toBe("/settings");
});

test("An account pulls its notebook and preferences, then clears its view on sign-out", async ({ page }) => {
  test.skip(!endpoint, "A Supabase public URL is required in the app environment.");
  const site = new URL(endpoint!);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ sub: accountId, exp: 2_000_000_000 })).toString("base64url");
  const user = { id: accountId, aud: "authenticated", role: "authenticated", email: "learner@example.test", app_metadata: { provider: "google" }, user_metadata: { full_name: "Người học thử" } };
  const session = { user, access_token: `${header}.${payload}.mock`, refresh_token: "mock", expires_at: 2_000_000_000, token_type: "bearer" };
  const sessionKey = `sb-${site.hostname.split(".")[0]}-auth-token`;
  await page.addInitScript(({ sessionKey, session }) => { localStorage.setItem(sessionKey, JSON.stringify(session)); }, { sessionKey, session });
  let scoped = false;
  let uploaded: Record<string, unknown>[] = [];
  await page.route(`${site.origin}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/logout")) return route.fulfill({ status: 204 });
    if (url.pathname.endsWith("/user")) return route.fulfill({ json: user });
    if (url.pathname.endsWith("/events")) {
      if (route.request().method() === "POST") {
        uploaded = route.request().postDataJSON() as Record<string, unknown>[];
        return route.fulfill({ status: 201 });
      }
      if (url.searchParams.has("id")) {
        return route.fulfill({ json: uploaded.map((event, index) => ({ ...event, sync_seq: index + 2 })) });
      }
      scoped = scoped || url.searchParams.get("user_id") === `eq.${accountId}`;
      return route.fulfill({ json: url.searchParams.get("sync_seq") === "gt.0" ? [{
        id: "22222222-2222-4222-8222-222222222222", device_id: "33333333-3333-4333-8333-333333333333",
        ts: "2026-12-05T00:00:00.000Z", sync_seq: 1, type: "account_data_changed",
        payload: { v: 1, changes: [
          { store: "preferences", key: "theme", value: "dark" },
          { store: "notebook", key: "sync-example", item: { id: "sync-example", kind: "vocab", content: "Follow up", status: "known", reviewCount: 2, createdAt: "2026-12-05", updatedAt: "2026-12-05" } },
        ] },
      }] : [] });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/settings");
  await expect(page.getByText(user.email)).toBeVisible();
  await expect(page.getByText("Đã đồng bộ với tài khoản Google.")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(scoped).toBe(true);
  await page.getByRole("link", { name: "Sổ tay", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Follow up" })).toBeVisible();
  await page.getByRole("button", { name: "Cần ôn", exact: true }).click();
  await expect.poll(() => uploaded[0]).toMatchObject({
    type: "account_data_changed",
    payload: { changes: [{ store: "notebook", item: { status: "review" } }] },
  });
  await page.getByRole("link", { name: "Cài đặt", exact: true }).first().click();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page.getByRole("button", { name: "Đăng nhập bằng Google" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "Sổ tay", exact: true }).first().click();
  await expect(page.getByText("Chưa có mục nào trong mục này.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Follow up" })).toHaveCount(0);
});
