import assert from 'assert';
import { generateSlug, extractArticleId } from './src/js/utils/slugify.js';
import { validateImageFile, MAX_IMAGES_PER_STORY, MAX_FILE_SIZE_BYTES } from './src/js/utils/imageCompressor.js';
import articleHandler from './api/article.js';
import sitemapHandler from './api/sitemap.js';
import articlesHandler from './api/articles.js';
import { getAllArticles, findArticleByIdOrSlug, saveArticle } from './api/_db.js';

console.log('--- STARTING PRD AUTOMATED TEST SUITE ---');

// -------------------------------------------------------------------
// TEST SUITE 1: KANNADA TRANSLITERATION & SLUG GENERATION (R4 & T11)
// -------------------------------------------------------------------
console.log('\n[TEST 1] Testing Kannada Transliteration & Slug Generation (R4)...');
const sampleHeadline = 'ಸಾಗರದಲ್ಲಿ ಅಡಿಕೆ ಮಾರುಕಟ್ಟೆ ಚೇತರಿಕೆ: ಧಾರಣೆ ₹52,000 ಕ್ಕೆ ಏರಿಕೆ';
const generatedSlug = generateSlug(sampleHeadline);
console.log(`Headline: "${sampleHeadline}"`);
console.log(`Generated Slug: "${generatedSlug}"`);
assert.ok(generatedSlug.length > 0, 'Slug must not be empty');
assert.ok(generatedSlug.length <= 80, 'Slug must be <= 80 characters');
assert.ok(/^[a-z0-9-]+$/.test(generatedSlug), 'Slug must only contain lowercase English letters, numbers and hyphens');
assert.ok(!generatedSlug.startsWith('-') && !generatedSlug.endsWith('-'), 'Slug must not start or end with hyphen');
console.log('✓ Test 1 Passed: Kannada transliteration and slug generation works perfectly.');

// -------------------------------------------------------------------
// TEST SUITE 2: EXTRACT ARTICLE ID (R1 & R2)
// -------------------------------------------------------------------
console.log('\n[TEST 2] Testing Extract Article ID from Slug / Canonical URL (R2)...');
const testCases = [
  { input: 'sagaradalli-adike-marukatte-chetarike-live-1795261628485', expected: 'live-1795261628485' },
  { input: 'live-1795261628485', expected: 'live-1795261628485' },
  { input: 'accident-shivamogga-road-art-12345', expected: 'art-12345' },
  { input: 'art-12345', expected: 'art-12345' }
];

testCases.forEach(tc => {
  const extracted = extractArticleId(tc.input);
  assert.strictEqual(extracted, tc.expected, `Expected ${tc.expected} but got ${extracted}`);
  console.log(`  "${tc.input}" -> "${extracted}" ✓`);
});
console.log('✓ Test 2 Passed: Article ID extraction from URLs is robust.');

// -------------------------------------------------------------------
// TEST SUITE 3: IMAGE VALIDATION (R13, R14, T4, T5, T6)
// -------------------------------------------------------------------
console.log('\n[TEST 3] Testing Image Validation & Limits (R13, R14, T5, T6)...');

// Valid JPG
const validJpg = { name: 'photo1.jpg', type: 'image/jpeg', size: 2 * 1024 * 1024 };
const resValid = validateImageFile(validJpg);
assert.strictEqual(resValid.valid, true);
console.log('  Valid 2MB JPG accepted ✓');

// Valid WebP
const validWebp = { name: 'event.webp', type: 'image/webp', size: 500 * 1024 };
assert.strictEqual(validateImageFile(validWebp).valid, true);
console.log('  Valid WebP accepted ✓');

// Invalid File Type (PDF renamed or uploaded)
const invalidPdf = { name: 'document.pdf', type: 'application/pdf', size: 1024 * 1024 };
const resPdf = validateImageFile(invalidPdf);
assert.strictEqual(resPdf.valid, false);
assert.ok(resPdf.error.includes('ಕೇವಲ JPG, PNG ಮತ್ತು WebP'), 'Error message must clearly state allowed types');
console.log(`  PDF rejected with message: "${resPdf.error}" ✓`);

// File larger than 8MB (e.g. 12 MB - Test T6)
const hugeImage = { name: 'huge_12mb.jpg', type: 'image/jpeg', size: 12 * 1024 * 1024 };
const resHuge = validateImageFile(hugeImage);
assert.strictEqual(resHuge.valid, false);
assert.ok(resHuge.error.includes('ಗರಿಷ್ಠ 8 MB'), 'Error message must state 8 MB limit');
console.log(`  12 MB file rejected with message: "${resHuge.error}" ✓`);

// Limit: 10 photos max (Test T5)
assert.strictEqual(MAX_IMAGES_PER_STORY, 10, 'Max photos limit must be 10');
console.log('✓ Test 3 Passed: File types, size limits and photo limits enforced.');

// -------------------------------------------------------------------
// TEST SUITE 4: SEED & RETRIEVE STORY (R19, R21)
// -------------------------------------------------------------------
console.log('\n[TEST 4] Testing Story Persistence & Multi-Photo Storage...');
const testStoryId = 'live-1795261628485';
const testStorySlug = 'sagara-live-news-coverage';
saveArticle({
  id: testStoryId,
  slug: testStorySlug,
  title: 'ಸಾಗರಸುತ್ತ ವಿಶೇಷ ವರದಿ: ಮಲೆನಾಡಿನಲ್ಲಿ ಅಡಿಕೆ ಮಾರುಕಟ್ಟೆ ಚೇತರಿಕೆ',
  headline: 'ಸಾಗರಸುತ್ತ ವಿಶೇಷ ವರದಿ: ಮಲೆನಾಡಿನಲ್ಲಿ ಅಡಿಕೆ ಮಾರುಕಟ್ಟೆ ಚೇತರಿಕೆ',
  summary: 'ಸಾಗರ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಅಡಿಕೆ ಧಾರಣೆ ದಾಖಲೆಯ ₹52,000 ಕ್ಕೆ ಏರಿಕೆಯಾಗಿದ್ದು ಬೆಳೆಗಾರರಲ್ಲಿ ಸಂತಸ ಮೂಡಿಸಿದೆ.',
  body: '<p>ಸಾಗರ ಎಪಿಎಂಸಿ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಅಡಿಕೆ ಧಾರಣೆ ದಾಖಲೆಯ ₹52,000 ಕ್ಕೆ ಏರಿಕೆಯಾಗಿದೆ.</p><p>ರೈತರು ಹಾಗೂ ವರ್ತಕರು ಸಕ್ರಿಯವಾಗಿ ಭಾಗವಹಿಸಿದ್ದಾರೆ.</p>',
  category: 'agri',
  categoryLabel: 'ಕೃಷಿ & ಅಡಿಕೆ',
  author: 'ಜಿ. ನಾಗೇಶ್ (G Nagesh)',
  publishedAt: '2026-11-22T10:00:00.000Z',
  images: [
    { url: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?w=1200', caption: 'ಅಡಿಕೆ ತೋಟ', order: 0, isCover: true },
    { url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1200', caption: 'ಜಲಪಾತ ಪರಿಸರ', order: 1, isCover: false },
    { url: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=1200', caption: 'ಸಾಗರ ಪಟ್ಟಣ', order: 2, isCover: false }
  ],
  isOwnerUpload: true
});

const retrieved = findArticleByIdOrSlug(testStoryId);
assert.ok(retrieved, 'Article must be retrievable by ID');
assert.strictEqual(retrieved.images.length, 3, 'Article must store all 3 photos');
assert.strictEqual(retrieved.images[0].isCover, true, 'First photo must be cover');
console.log('✓ Test 4 Passed: Multi-photo story saved and retrievable.');

// -------------------------------------------------------------------
// TEST SUITE 5: SERVER-SIDE RENDERING & META TAGS (R7, R8, R9, R10, T1, T3, T4)
// -------------------------------------------------------------------
console.log('\n[TEST 5] Testing SSR Article Page & Social Meta Tags (R7, R8, R9, R10)...');

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(name, val) { this.headers[name] = val; },
    writeHead(code, h) { this.statusCode = code; if (h) Object.assign(this.headers, h); },
    end(content) { if (content) this.body = content; }
  };
}

// 5a. Test 301 Redirect for legacy ?news=<id> (R3, T1)
const legacyReq = { url: `/?news=${testStoryId}` };
const legacyRes = mockRes();
await articleHandler(legacyReq, legacyRes);
assert.strictEqual(legacyRes.statusCode, 301, 'Legacy ?news=<id> must 301 redirect');
assert.ok(legacyRes.headers.Location.includes(testStoryId), 'Redirect must point to canonical URL containing story ID');
console.log(`  301 Redirect verified: "${legacyReq.url}" -> "${legacyRes.headers.Location}" ✓`);

// 5b. Test canonical article URL SSR (R7, R8, R9, R10)
const canonicalReq = { url: `/news/${testStorySlug}-${testStoryId}` };
const canonicalRes = mockRes();
await articleHandler(canonicalReq, canonicalRes);
assert.strictEqual(canonicalRes.statusCode, 200, 'Canonical article URL must return 200 OK');
const html = canonicalRes.body;

// Assert meta tags in HTML
assert.ok(html.includes('<title>ಸಾಗರಸುತ್ತ ವಿಶೇಷ ವರದಿ'), 'HTML must contain story title');
assert.ok(html.includes('property="og:title"'), 'HTML must contain og:title');
assert.ok(html.includes('property="og:image"'), 'HTML must contain og:image');
assert.ok(html.includes('property="og:description"'), 'HTML must contain og:description');
assert.ok(html.includes('property="og:url"'), 'HTML must contain og:url');
assert.ok(html.includes('property="og:type" content="article"'), 'HTML must contain og:type=article');
assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), 'HTML must contain twitter:card');
assert.ok(html.includes('rel="canonical"'), 'HTML must contain canonical link');
assert.ok(html.includes('"@type":"NewsArticle"') || html.includes('"@type": "NewsArticle"'), 'HTML must contain Schema.org NewsArticle');

// Assert pre-rendered body and gallery
assert.ok(html.includes('ಅಡಿಕೆ ಧಾರಣೆ ದಾಖಲೆಯ ₹52,000'), 'HTML must contain pre-rendered body content');
assert.ok(html.includes('ಫೋಟೋ ಗ್ಯಾಲರಿ'), 'HTML must contain photo gallery section');
console.log('  SSR HTML contains all required Open Graph, Twitter, JSON-LD and pre-rendered body tags ✓');
console.log('✓ Test 5 Passed: Rich Link Preview and SSR verified.');

// -------------------------------------------------------------------
// TEST SUITE 6: UNKNOWN ID 404 PAGE (R5, T9)
// -------------------------------------------------------------------
console.log('\n[TEST 6] Testing 404 Friendly Page for Unknown Story ID (R5, T9)...');
const req404 = { url: '/news/non-existent-story-live-9999999999' };
const res404 = mockRes();
await articleHandler(req404, res404);
assert.strictEqual(res404.statusCode, 404, 'Unknown ID must return HTTP 404');
assert.ok(res404.body.includes('404 Not Found') || res404.body.includes('ಕಂಡುಬಂದಿಲ್ಲ'), 'Must return friendly Kannada 404 page');
assert.ok(res404.body.includes('ಇತ್ತೀಚಿನ ಪ್ರಮುಖ ಸುದ್ದಿಗಳು'), '404 page must show latest stories');
console.log('✓ Test 6 Passed: Unknown story returns friendly 404 page with latest news.');

// -------------------------------------------------------------------
// TEST SUITE 7: SITEMAP XML GENERATION (R11)
// -------------------------------------------------------------------
console.log('\n[TEST 7] Testing Dynamic Sitemap Generation (R11)...');
const sitemapReq = { url: '/sitemap.xml' };
const sitemapRes = mockRes();
await sitemapHandler(sitemapReq, sitemapRes);
assert.strictEqual(sitemapRes.statusCode, 200, 'Sitemap must return 200 OK');
assert.ok(sitemapRes.headers['Content-Type'].includes('xml'), 'Sitemap must have XML content type');
const sitemapXml = sitemapRes.body;
assert.ok(sitemapXml.includes('<urlset'), 'Sitemap must be valid urlset');
assert.ok(sitemapXml.includes('<news:news>'), 'Sitemap must contain Google News schema');
assert.ok(sitemapXml.includes(testStoryId), 'Sitemap must contain published story URL');
console.log('✓ Test 7 Passed: Dynamic XML sitemap verified.');

console.log('\n========================================');
console.log('ALL PRD TEST SUITE CHECKS PASSED SUCCESSFULLY!');
console.log('========================================\n');
