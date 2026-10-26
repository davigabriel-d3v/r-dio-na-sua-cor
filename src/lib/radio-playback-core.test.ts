import { describe, expect, it } from "vitest";
import {
  extractYouTubeVideoId,
  resolvePlaybackTarget,
  sameMediaSource,
} from "./radio-playback-core";

const track = {
  id: "track-1",
  title: "Louvor teste",
  storage_path: "folder/louvor.mp3",
  created_at: "2026-10-26T20:20:31.000Z",
};

describe("radio playback source selection", () => {
  it("uses the live stream when custom playback is disabled, even if a stale URL exists", () => {
    expect(resolvePlaybackTarget({
      custom_mode: false,
      selected_track_id: track.id,
      live_enabled: false,
      youtube_video_url: "https://youtu.be/abcdefghijk",
    }, track)).toMatchObject({ mode: "live", title: "Rádio ao vivo" });
  });

  it("prioritizes the live broadcast", () => {
    expect(resolvePlaybackTarget({
      custom_mode: true,
      selected_track_id: track.id,
      live_enabled: true,
      youtube_video_url: "https://youtu.be/abcdefghijk",
    }, track)).toMatchObject({ mode: "live", title: "Transmissão ao vivo" });
  });

  it("keeps the library playing while a YouTube link is only prepared", () => {
    expect(resolvePlaybackTarget({
      custom_mode: true,
      selected_track_id: track.id,
      live_enabled: false,
      youtube_video_url: "https://youtu.be/abcdefghijk",
    }, track)).toMatchObject({ mode: "library", trackId: track.id });
  });

  it("activates YouTube only after the library selection is cleared", () => {
    expect(resolvePlaybackTarget({
      custom_mode: true,
      selected_track_id: null,
      live_enabled: false,
      youtube_video_url: "https://youtu.be/abcdefghijk",
    }, null)).toMatchObject({ mode: "youtube", youtubeId: "abcdefghijk", trackId: null });
  });

  it("selects only the database-selected library track", () => {
    expect(resolvePlaybackTarget({
      custom_mode: true,
      selected_track_id: track.id,
      live_enabled: false,
      youtube_video_url: null,
    }, track)).toMatchObject({ mode: "library", trackId: track.id, storagePath: track.storage_path });
    expect(resolvePlaybackTarget({
      custom_mode: true,
      selected_track_id: "another-track",
      live_enabled: false,
      youtube_video_url: null,
    }, track)).toMatchObject({ mode: "live" });
  });

  it("extracts YouTube IDs and compares relative/absolute source URLs", () => {
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=abcdefghijk")).toBe("abcdefghijk");
    expect(extractYouTubeVideoId("not a link")).toBeNull();
    expect(sameMediaSource("/audio.mp3", "https://radio.example/audio.mp3", "https://radio.example/")).toBe(true);
    expect(sameMediaSource("https://radio.example/old.mp3", "https://radio.example/new.mp3")).toBe(false);
  });
});
