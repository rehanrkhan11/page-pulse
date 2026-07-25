# Page Pulse

A small web tool that audits any URL: HTTP status, response time, title, meta
description, H1 count, images missing alt text, and approximate word count.

Built for the Digital Heroes SDE internship task (Tasks A + B).

## Setup

```bash
npm install
npm start          # runs on http://localhost:3000
```

Run the tests:

```bash
npm test
```

## API contract

### `POST /api/audit`

**Request body**

```json
{ "url": "https://example.com" }
```

**Success response — `200`**

```json
{
  "url": "https://example.com",
  "httpStatus": 200,
  "responseTimeMs": 145,
  "title": "Example Domain",
  "metaDescription": null,
  "h1Count": 1,
  "totalImages": 0,
  "imagesMissingAlt": 0,
  "wordCount": 28
}
```

**Error responses**

| Status | Condition                                  |
|--------|---------------------------------------------|
| 400    | Missing or malformed `url`                   |
| 415    | URL did not return `text/html`               |
| 502    | Unreachable host, or the page returned nothing |
| 504    | Request timed out (8s)                       |

Every error returns `{ "error": "<human-readable message>" }`. The server
never crashes on a bad request — see `lib/fetchPage.js` and `server.js` for
the full mapping from internal error codes to HTTP responses.

## Project structure

```
server.js          Express app + the /api/audit route
lib/fetchPage.js    URL validation + fetch-with-timeout (network layer)
lib/analyze.js       Pure HTML parsing (title, meta, H1s, alt text, words)
public/index.html    Frontend: form, fetch call, result rendering
tests/analyze.test.js  Unit tests for the parsing logic
```

## Design decisions

**1. Split parsing from fetching.**
`lib/analyze.js` takes an HTML string and returns metrics — it never touches
the network. `lib/fetchPage.js` handles the HTTP request, timeout, and
content-type check. This means the parsing logic (the part with real edge
cases: missing tags, malformed markup, empty pages) can be unit tested in
milliseconds with no network flakiness, which is what the Task B tests
exercise directly.

**2. Typed error strings instead of generic exceptions.**
Internal functions throw `Error` objects with short machine-readable
messages (`INVALID_URL`, `TIMEOUT`, `NOT_HTML`, `EMPTY_BODY`, `FETCH_FAILED`).
The route handler maps each to a specific HTTP status and a human-readable
message via a lookup table. This keeps "what went wrong" and "how we tell
the user" cleanly separated, and made it easy to guarantee the route never
throws an unhandled exception — anything unexpected falls through to a
logged 500 instead of crashing the process.

**3. "Missing alt text" counts both absent and empty `alt` attributes.**
An `<img>` with no `alt` attribute and one with `alt=""` are treated the
same way (both count as missing), since both fail an accessibility audit in
practice — `alt=""` is only meaningful for genuinely decorative images, and
a generic auditor can't tell the difference. This is a judgment call I'd
flag to a real client rather than assume silently.

## What I'd do with another day

Word count is a naive whitespace split on the rendered `<body>` text, so it
doesn't distinguish navigation/footer boilerplate from actual content. I'd
add a simple main-content heuristic (e.g. prefer `<main>`/`<article>` when
present) so the count reflects the page's actual copy rather than the whole
DOM.

## AI usage

Used Claude to scaffold the Express/Cheerio structure and the error-mapping
table, then rewrote the analyze/fetch split myself to separate concerns
(pure parsing vs. network), added the empty-alt edge case, and tightened
the test cases and error messages by hand.
