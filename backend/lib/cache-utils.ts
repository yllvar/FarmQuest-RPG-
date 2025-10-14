/**
 * Caching Utilities for API Responses
 * DO NOT over-engineer: Use simple ETags and Cache-Control headers
 */

import crypto from "crypto";

/**
 * Generate ETag from data
 */
export function generateETag(data: any): string {
  const hash = crypto.createHash("md5").update(JSON.stringify(data)).digest("hex");
  return `"${hash}"`;
}

/**
 * Check if request has matching ETag
 */
export function checkETag(request: Request, etag: string): boolean {
  const ifNoneMatch = request.headers.get("if-none-match");
  return ifNoneMatch === etag;
}

/**
 * Add cache headers to response
 */
export function addCacheHeaders(
  headers: Headers,
  options: {
    maxAge?: number; // seconds
    sMaxAge?: number; // seconds (CDN)
    staleWhileRevalidate?: number; // seconds
    etag?: string;
  } = {}
): void {
  const {
    maxAge = 60, // 1 minute default
    sMaxAge = 300, // 5 minutes for CDN
    staleWhileRevalidate = 60,
    etag,
  } = options;

  // Cache-Control header
  const cacheControl = [
    `max-age=${maxAge}`,
    `s-maxage=${sMaxAge}`,
    `stale-while-revalidate=${staleWhileRevalidate}`,
  ].join(", ");

  headers.set("Cache-Control", cacheControl);

  // ETag for conditional requests
  if (etag) {
    headers.set("ETag", etag);
  }

  // Vary header (important for caching by different criteria)
  headers.set("Vary", "Accept-Encoding");
}

/**
 * Create a cached JSON response
 */
export function createCachedResponse(
  data: any,
  options: {
    maxAge?: number;
    sMaxAge?: number;
    staleWhileRevalidate?: number;
    status?: number;
  } = {}
): Response {
  const { status = 200, ...cacheOptions } = options;

  const etag = generateETag(data);
  const headers = new Headers({
    "Content-Type": "application/json",
  });

  addCacheHeaders(headers, { ...cacheOptions, etag });

  return new Response(JSON.stringify(data), {
    status,
    headers,
  });
}

/**
 * Handle conditional GET request
 */
export function handleConditionalGet(
  request: Request,
  data: any,
  cacheOptions: {
    maxAge?: number;
    sMaxAge?: number;
    staleWhileRevalidate?: number;
  } = {}
): Response {
  const etag = generateETag(data);

  // Check if client has cached version
  if (checkETag(request, etag)) {
    const headers = new Headers();
    addCacheHeaders(headers, { ...cacheOptions, etag });

    return new Response(null, {
      status: 304, // Not Modified
      headers,
    });
  }

  // Return full response with cache headers
  return createCachedResponse(data, cacheOptions);
}
