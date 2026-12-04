import { expect, it } from "vitest";
import { getYouTubeId } from "../src/lib/youtube";

it("accepts YouTube URLs with a video ID only from supported HTTPS hosts", () => {
  expect(getYouTubeId("https://youtu.be/abcdefghijk?t=30")).toBe("abcdefghijk");
  expect(getYouTubeId("https://www.youtube.com/watch?v=abcdefghijk")).toBe("abcdefghijk");
  expect(getYouTubeId("https://youtube.com.example.net/watch?v=abcdefghijk")).toBeNull();
  expect(getYouTubeId("https://youtu.be/too-short")).toBeNull();
});
