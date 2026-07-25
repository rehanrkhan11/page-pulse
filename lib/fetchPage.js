const FETCH_TIMEOUT_MS = 8000;

/**
 * Validates that a string is a well-formed, fetchable http(s) URL.
 * @param {string} rawUrl
 * @returns {URL}
 * @throws {Error} INVALID_URL
 */
function validateUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('INVALID_URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('INVALID_URL');
  }
  return parsed;
}

/**
 * Fetches a URL with a timeout, returning status, timing, headers and body.
 * Throws typed errors the route handler can map to clean HTTP responses.
 *
 * @param {string} rawUrl
 * @returns {Promise<{status:number, responseTimeMs:number, html:string}>}
 */
async function fetchPage(rawUrl) {
  const url = validateUrl(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  const start = Date.now();
  let response;
  try {
    response = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'User-Agent': 'PagePulse-Auditor/1.0' },
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('TIMEOUT');
    }
    throw new Error('FETCH_FAILED');
  } finally {
    clearTimeout(timer);
  }
  const responseTimeMs = Date.now() - start;

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html')) {
    throw new Error('NOT_HTML');
  }

  const html = await response.text();

  return {
    status: response.status,
    responseTimeMs,
    html,
  };
}

module.exports = { fetchPage, validateUrl };
