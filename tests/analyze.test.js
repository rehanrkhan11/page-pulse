const { analyzeHtml } = require('../lib/analyze');

describe('analyzeHtml', () => {
  test('happy path: well-formed page with all fields present', () => {
    const html = `
      <html>
        <head>
          <title>  Best Shopify Agency  </title>
          <meta name="description" content="We build fast Shopify stores.">
        </head>
        <body>
          <h1>Welcome</h1>
          <img src="a.jpg" alt="hero image">
          <img src="b.jpg" alt="">
          <img src="c.jpg">
          <p>Some short paragraph of body copy for word counting purposes.</p>
        </body>
      </html>
    `;

    const result = analyzeHtml(html);

    expect(result.title).toBe('Best Shopify Agency');
    expect(result.metaDescription).toBe('We build fast Shopify stores.');
    expect(result.h1Count).toBe(1);
    expect(result.totalImages).toBe(3);
    // b.jpg has empty alt, c.jpg has no alt attribute at all -> both count as missing
    expect(result.imagesMissingAlt).toBe(2);
    expect(result.wordCount).toBeGreaterThan(0);
  });

  test('failure case: empty HTML body throws EMPTY_BODY', () => {
    expect(() => analyzeHtml('')).toThrow('EMPTY_BODY');
    expect(() => analyzeHtml('   ')).toThrow('EMPTY_BODY');
  });

  test('failure case: page with no title/meta/h1/images degrades gracefully instead of throwing', () => {
    const html = '<html><head></head><body><p>Just some text.</p></body></html>';

    const result = analyzeHtml(html);

    expect(result.title).toBeNull();
    expect(result.metaDescription).toBeNull();
    expect(result.h1Count).toBe(0);
    expect(result.totalImages).toBe(0);
    expect(result.imagesMissingAlt).toBe(0);
    expect(result.wordCount).toBeGreaterThan(0);
  });

  test('non-string input throws EMPTY_BODY rather than crashing', () => {
    expect(() => analyzeHtml(null)).toThrow('EMPTY_BODY');
    expect(() => analyzeHtml(undefined)).toThrow('EMPTY_BODY');
  });
});
