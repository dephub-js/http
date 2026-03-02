/**
 * Supported HTTP methods for type-safe requests
 */
export type HttpMethod =
  | 'DELETE'
  | 'GET'
  | 'HEAD'
  | 'OPTIONS'
  | 'PATCH'
  | 'POST'
  | 'PUT';

/**
 * Enhanced fetch options with timeout, delay, and Next.js support
 */
export interface HttpOptions extends Omit<RequestInit, 'headers' | 'method'> {
  /** Delay in milliseconds before starting request (throttling) */
  delay?: number;
  /** Headers to include in the request */
  headers?: HeadersInit | (KnownHeaders & Record<string, string>);
  /** HTTP method to use (default: 'GET') */
  method?: HttpMethod;
  /** Next.js-specific fetch options */
  next?: NextFetchOptions;
  /** Maximum time in milliseconds before aborting request */
  timeout?: number;
}

/**
 * Type-safe HTTP headers with autocomplete support
 */
export interface KnownHeaders {
  Accept?: '*/*';
  'Accept-Language'?: string;
  'Authentication-Control'?: string;
  'Authentication-Info'?: string;
  Authorization?: string;
  'Cache-Control'?: string;
  'Content-Language'?: string;
  'Content-Type'?:
    | 'application/javascript'
    | 'application/json'
    | 'application/ld+json'
    | 'application/octet-stream'
    | 'application/pdf'
    | 'application/x-www-form-urlencoded'
    | 'application/xml'
    | 'multipart/form-data'
    | 'text/html'
    | 'text/plain';
  Cookie?: string;
  'If-Modified-Since'?: string;
  'If-None-Match'?: string;
  Origin?: string;
  'Proxy-Authenticate'?: string;
  Referer?: string;
  'Set-Cookie'?: string;
  'User-Agent'?: string;
  'WWW-Authenticate'?: string;
  'X-Forwarded-For'?: string;
  'X-Page'?: string;
  'X-Requested-With'?: string;
}

/**
 * Next.js-specific fetch options for enhanced caching
 */
export interface NextFetchOptions {
  /** Cache behavior for the request */
  cache?: 'default' | 'force-cache' | 'no-store';
  /** Revalidate cache after specified seconds */
  revalidate?: number;
  /** Tags for cache invalidation or revalidation */
  tags?: string[];
}

/**
 * Utility function to pause execution
 * @param ms - Time to wait in milliseconds
 */
const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Enhanced HTTP client with timeout, delay, and Next.js support
 * @param url - URL or RequestInfo for the HTTP request
 * @param options - Configuration options including timeout, delay, and Next.js options
 * @returns Promise resolving to Response object
 * @example
 * ```typescript
 * // Basic GET request
 * const response = await http('https://api.example.com/data');
 *
 * // POST with JSON body and timeout
 * const result = await http('https://api.example.com/users', {
 *   method: 'POST',
 *   timeout: 5000,
 *   headers: { 'Content-Type': 'application/json' },
 *   body: JSON.stringify({ name: 'John' })
 * });
 *
 * // With Next.js caching
 * const cached = await http('/api/data', {
 *   next: { revalidate: 60, tags: ['data'] }
 * });
 * ```
 */
export const http = async (
  url: RequestInfo | URL,
  options: HttpOptions = {},
): Promise<Response> => {
  const { delay = 0, timeout = 0, ...fetchOptions } = options;

  // Apply delay if specified
  if (delay > 0) await wait(delay);

  let abortController: AbortController | undefined;

  // Handle timeout
  if (timeout > 0) {
    abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController?.abort(), timeout);

    // Combine with existing signal if present
    if (fetchOptions.signal) {
      // Fallback implementation for AbortSignal.any
      const combinedController = new AbortController();

      const abortHandler = () => combinedController.abort();
      fetchOptions.signal.addEventListener('abort', abortHandler);
      abortController.signal.addEventListener('abort', abortHandler);

      fetchOptions.signal = combinedController.signal;
    } else {
      fetchOptions.signal = abortController.signal;
    }

    try {
      const response = await fetch(url, fetchOptions as RequestInit);
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  // Request without timeout
  return fetch(url, fetchOptions as RequestInit);
};
