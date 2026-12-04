import { expect, it } from "vitest";
import { isSupportedPushEndpoint } from "../src/lib/push-endpoint";

it("allows standard browser push services and excludes arbitrary destinations", () => {
  expect(isSupportedPushEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
  expect(isSupportedPushEndpoint("https://web.push.apple.com/a/b")).toBe(true);
  expect(isSupportedPushEndpoint("https://fcm.googleapis.com.example.net/fcm/send/abc")).toBe(false);
  expect(isSupportedPushEndpoint("https://127.0.0.1:443/")).toBe(false);
  expect(isSupportedPushEndpoint("http://fcm.googleapis.com/b")).toBe(false);
});
