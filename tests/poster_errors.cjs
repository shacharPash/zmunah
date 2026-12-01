const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('api/template.html', 'utf8');
const start = html.indexOf('    const POSTER_QUOTA_MESSAGE');
const end = html.indexOf('    // Get file extension based on blob type');
assert.ok(start > 0 && end > start, 'poster error helpers must exist');
const context = { POSTERS_PER_HOUR: 10 };
vm.createContext(context);
vm.runInContext(html.slice(start, end) + '\nthis.posterErrorMessage = posterErrorMessage; this.isHebrewMessage = isHebrewMessage; this.GENERIC = POSTER_GENERIC_ERROR; this.posterQuotaPartialMessage = posterQuotaPartialMessage;', context);
const { posterErrorMessage, isHebrewMessage, GENERIC, posterQuotaPartialMessage } = context;
const hebrew = /[֐-׿]/;

// Our own handler's Hebrew text is shown as is.
assert.equal(posterErrorMessage(413, 'התמונה או הבקשה גדולות מדי'), 'התמונה או הבקשה גדולות מדי');
assert.equal(posterErrorMessage(503, ' הגענו למכסת הפוסטרים היומית באתר. '), 'הגענו למכסת הפוסטרים היומית באתר.');

// The deployed rate limiter answers with English JSON; never show it raw.
const limited = posterErrorMessage(429, '{"error": "Rate limit exceeded. Try again later."}');
assert.match(limited, hebrew);
assert.doesNotMatch(limited, /Rate limit|\{/);
assert.equal(limited, 'הגעתם למגבלה של 10 זְמוּנוֹת בשעה. נסו שוב מאוחר יותר.');

// A batch cut short by the quota reports how many were made and why.
assert.equal(posterQuotaPartialMessage(4, 6), '⚠️ נוצרו 4 מתוך 6 זְמוּנוֹת. ' + limited);

// The batch cap in the page must match the hosted quota.
assert.match(html, /const POSTERS_PER_HOUR = 10;/);
assert.match(html, /id="weeksAhead"[^>]*max="10"/);
const poster = fs.readFileSync('api/poster.py', 'utf8');
assert.match(poster, /^POSTERS_PER_HOUR = 10$/m);

// English and HTML platform errors get a Hebrew message by status.
for (const [status, body] of [
  [503, 'Service unavailable. Try again later.'],
  [504, 'An error occurred with your deployment\n\nFUNCTION_INVOCATION_TIMEOUT'],
  [502, '<!DOCTYPE html><html><body><h1>שגיאה</h1></body></html>'],
  [413, 'Request Entity Too Large'],
  [400, ''],
  [0, undefined],
]) {
  const message = posterErrorMessage(status, body);
  assert.match(message, hebrew, `status ${status}`);
  assert.doesNotMatch(message, /[<>{}]|FUNCTION|Entity|unavailable/, `status ${status}`);
}
assert.equal(posterErrorMessage(400, 'Bad Request'), GENERIC);
assert.notEqual(posterErrorMessage(504, ''), GENERIC);

assert.equal(isHebrewMessage('Failed to fetch'), false);
assert.equal(isHebrewMessage('Load failed'), false);
assert.equal(isHebrewMessage(undefined), false);
assert.equal(isHebrewMessage('קובץ ה-GIF גדול מדי'), true);
console.log('poster error messages ok');
