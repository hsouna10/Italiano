const test = require("node:test");
const assert = require("node:assert/strict");
const geminiService = require("./geminiService");

const originalApiKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_MODEL;
const originalFetch = global.fetch;

test.afterEach(() => {
  if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalApiKey;
  if (originalModel === undefined) delete process.env.GEMINI_MODEL;
  else process.env.GEMINI_MODEL = originalModel;
  global.fetch = originalFetch;
});

test("refuses Gemini requests when no API key is configured", async () => {
  delete process.env.GEMINI_API_KEY;
  await assert.rejects(geminiService.generateJson("prompt"), error => error.statusCode === 503);
});

test("sends a structured request and parses Gemini JSON", async () => {
  process.env.GEMINI_API_KEY = "test-key-not-a-secret";
  process.env.GEMINI_MODEL = "gemini-test";
  let requestOptions;
  global.fetch = async (url, options) => {
    requestOptions = { url, options };
    return {
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '{"answer":"ciao"}' }] } }],
      }),
    };
  };

  assert.deepEqual(await geminiService.generateJson("prompt"), { answer: "ciao" });
  assert.match(requestOptions.url, /models\/gemini-test:generateContent$/);
  assert.equal(requestOptions.options.headers["x-goog-api-key"], "test-key-not-a-secret");
  assert.equal(JSON.parse(requestOptions.options.body).generationConfig.responseMimeType, "application/json");
});

test("returns a useful quota error without forwarding provider details", async () => {
  process.env.GEMINI_API_KEY = "test-key-not-a-secret";
  global.fetch = async () => ({ ok: false, status: 429, json: async () => ({ error: { message: "private details" } }) });

  await assert.rejects(geminiService.generateJson("prompt"), error => {
    assert.equal(error.statusCode, 429);
    assert.match(error.message, /Quota Gemini/);
    assert.doesNotMatch(error.message, /private details/);
    return true;
  });
});

test("rejects malformed Gemini JSON", async () => {
  process.env.GEMINI_API_KEY = "test-key-not-a-secret";
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }),
  });

  await assert.rejects(geminiService.generateJson("prompt"), error => error.statusCode === 502);
});