const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('api/template.html', 'utf8');
const start = html.indexOf('    const POSTER_GENERIC_ERROR');
const end = html.indexOf('    // Get file extension based on blob type');
assert.ok(start > 0 && end > start, 'poster error helpers must exist');
const context = {};
vm.createContext(context);
vm.runInContext(html.slice(start, end) + '\nthis.posterErrorMessage = posterErrorMessage; this.isHebrewMessage = isHebrewMessage; this.GENERIC = POSTER_GENERIC_ERROR;', context);
const { posterErrorMessage, isHebrewMessage, GENERIC } = context;
const hebrew = /[֐-׿]/;

// Our own handler's Hebrew text is shown as is.
assert.equal(posterErrorMessage(413, 'התמונה או הבקשה גדולות מדי'), 'התמונה או הבקשה גדולות מדי');
assert.equal(posterErrorMessage(503, ' הגענו למכסת הפוסטרים היומית באתר. '), 'הגענו למכסת הפוסטרים היומית באתר.');

// The deployed rate limiter answers with English JSON; never show it raw.
const limited = posterErrorMessage(429, '{"error": "Rate limit exceeded. Try again later."}');
assert.match(limited, hebrew);
assert.doesNotMatch(limited, /Rate limit|\{/);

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
