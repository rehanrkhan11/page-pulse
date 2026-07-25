const cheerio = require('cheerio');

/**
 * Parses raw HTML and derives the audit metrics.
 * Kept separate from the network layer so it can be unit tested
 * without making real HTTP requests.
 *
 * @param {string} html - raw HTML string of the fetched page
 * @returns {object} parsed report fields
 */
function analyzeHtml(html) {
  if (typeof html !== 'string' || html.trim().length === 0) {
    throw new Error('EMPTY_BODY');
  }

  const $ = cheerio.load(html);

  const title = $('title').first().text().trim() || null;

  const metaDescription =
    $('meta[name="description"]').attr('content')?.trim() || null;

  const h1Count = $('h1').length;

  let imagesMissingAlt = 0;
  let totalImages = 0;
  $('img').each((_, el) => {
    totalImages += 1;
    const alt = $(el).attr('alt');
    if (alt === undefined || alt.trim() === '') {
      imagesMissingAlt += 1;
    }
  });

  // Approximate word count: strip script/style, collapse whitespace, split.
  $('script, style, noscript').remove();
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.length === 0 ? 0 : bodyText.split(' ').length;

  return {
    title,
    metaDescription,
    h1Count,
    totalImages,
    imagesMissingAlt,
    wordCount,
  };
}

module.exports = { analyzeHtml };
