export const SIGNED_IMAGE_URL_TTL_SECONDS = 60 * 60;
export const SIGNED_IMAGE_REFRESH_INTERVAL_MS = 50 * 60 * 1000;

interface SignedUrlResult {
  path: string | null;
  signedUrl: string | null;
  error: string | null;
}

interface SignedUrlBucket {
  createSignedUrls(
    paths: string[],
    expiresIn: number,
  ): Promise<{
    data: SignedUrlResult[] | null;
    error: { message: string } | null;
  }>;
}

export async function createSignedImageUrlMap(
  bucket: SignedUrlBucket,
  paths: string[],
): Promise<Map<string, string>> {
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  if (uniquePaths.length === 0) return new Map();

  const { data, error } = await bucket.createSignedUrls(uniquePaths, SIGNED_IMAGE_URL_TTL_SECONDS);
  if (error) throw error;

  const urls = new Map<string, string>();
  for (const result of data ?? []) {
    if (result.error) throw new Error(result.error);
    if (result.path && result.signedUrl) urls.set(result.path, result.signedUrl);
  }

  if (urls.size !== uniquePaths.length) {
    throw new Error("Ein oder mehrere private Bilder konnten nicht geladen werden.");
  }
  return urls;
}
