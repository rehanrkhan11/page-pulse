const express = require('express');
const path = require('path');
const { fetchPage } = require('./lib/fetchPage');
const { analyzeHtml } = require('./lib/analyze');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const ERROR_RESPONSES = {
  INVALID_URL: { httpStatus: 400, message: 'That does not look like a valid http(s) URL.' },
  TIMEOUT: { httpStatus: 504, message: 'The page took too long to respond.' },
  FETCH_FAILED: { httpStatus: 502, message: 'Could not reach that URL. It may be down or blocking requests.' },
  NOT_HTML: { httpStatus: 415, message: 'That URL did not return an HTML page.' },
  EMPTY_BODY: { httpStatus: 502, message: 'The page returned an empty response.' },
};

app.post('/api/audit', async (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Missing "url" in request body.' });
  }

  try {
    const { status, responseTimeMs, html } = await fetchPage(url);
    const parsed = analyzeHtml(html);

    return res.json({
      url,
      httpStatus: status,
      responseTimeMs,
      ...parsed,
    });
  } catch (err) {
    const known = ERROR_RESPONSES[err.message];
    if (known) {
      return res.status(known.httpStatus).json({ error: known.message });
    }
    // Unexpected error: never crash the process, always return JSON.
    console.error('Unexpected /api/audit error:', err);
    return res.status(500).json({ error: 'Something went wrong auditing that page.' });
  }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Page Pulse listening on http://localhost:${PORT}`));
}

module.exports = app;
