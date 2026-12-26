import { describe, expect, it, vi } from "vitest";
import { createSignedImageUrlMap, SIGNED_IMAGE_URL_TTL_SECONDS } from "./signed-image-urls";

describe("createSignedImageUrlMap", () => {
  it("deduplicates paths and creates a path-to-URL map in one request", async () => {
    const createSignedUrls = vi.fn(async (paths: string[], expiresIn: number) => ({
      data: paths.map((path) => ({ path, signedUrl: `signed:${path}`, error: null })),
      error: null,
      expiresIn,
    }));

    const result = await createSignedImageUrlMap({ createSignedUrls }, ["house/item.jpg", "house/item.jpg"]);

    expect(createSignedUrls).toHaveBeenCalledWith(["house/item.jpg"], SIGNED_IMAGE_URL_TTL_SECONDS);
    expect(result).toEqual(new Map([["house/item.jpg", "signed:house/item.jpg"]]));
  });

  it("rejects incomplete or failed signing responses", async () => {
    await expect(createSignedImageUrlMap({
      createSignedUrls: async () => ({ data: [], error: null }),
    }, ["house/missing.jpg"])).rejects.toThrow("Ein oder mehrere private Bilder");

    await expect(createSignedImageUrlMap({
      createSignedUrls: async () => ({
        data: [{ path: "house/item.jpg", signedUrl: null, error: "expired" }],
        error: null,
      }),
    }, ["house/item.jpg"])).rejects.toThrow("expired");
  });
});
