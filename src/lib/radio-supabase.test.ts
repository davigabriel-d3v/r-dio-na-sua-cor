import { describe, expect, it } from "vitest";
import { extractYouTubeId } from "./radio-supabase";

describe("extractYouTubeId", () => {
  const id = "dQw4w9WgXcQ";

  it.each([
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}`,
    `https://youtube.com/shorts/${id}`,
    `https://youtube.com/live/${id}`,
    `https://youtube.com/embed/${id}`,
    `https://m.youtube.com/watch?v=${id}&feature=share`,
  ])("extracts a valid video ID from %s", (url) => {
    expect(extractYouTubeId(url)).toBe(id);
  });

  it.each([
    "not a URL",
    "https://example.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com/watch?v=too-short",
    "https://youtube.com/channel/UC1234567890",
    "javascript:alert(1)",
  ])("rejects invalid YouTube links: %s", (url) => {
    expect(extractYouTubeId(url)).toBeNull();
  });
});
