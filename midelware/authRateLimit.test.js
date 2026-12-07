const test = require("node:test");
const assert = require("node:assert/strict");
const authRateLimit = require("./authRateLimit");

test("limits repeated authentication requests and provides retry-after", () => {
  const ip = `test-${Date.now()}-${Math.random()}`;
  let passed = 0;
  let statusCode;
  let retryAfter;
  let responseBody;
  const req = { ip, path: "/auth/login" };
  const res = {
    set: (key, value) => { if (key === "Retry-After") retryAfter = value; },
    status: code => { statusCode = code; return res; },
    json: body => { responseBody = body; return res; },
  };

  for (let attempt = 0; attempt < 10; attempt += 1) {
    authRateLimit(req, res, () => { passed += 1; });
  }
  authRateLimit(req, res, () => { passed += 1; });

  assert.equal(passed, 10);
  assert.equal(statusCode, 429);
  assert.ok(Number(retryAfter) > 0);
  assert.match(responseBody.message, /Trop de tentatives/);
});
