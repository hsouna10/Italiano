const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const User = require("../model/User");
const authController = require("./authController");

const createUser = code => ({
  emailVerified: false,
  emailVerificationTokenHash: crypto
    .createHmac("sha256", "test-jwt-secret")
    .update(code)
    .digest("hex"),
  emailVerificationExpires: new Date(Date.now() + 10 * 60 * 1000),
  save: async function save() {},
});

const verifyCode = async (code, user) => {
  const originalFindOne = User.findOne;
  const originalJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-jwt-secret";
  User.findOne = () => ({ select: async () => user });

  const response = {
    statusCode: 200,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextError;

  try {
    await authController.verifyEmail(
      { body: { email: "student@example.com", code } },
      response,
      error => { nextError = error; }
    );
  } finally {
    User.findOne = originalFindOne;
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
  }

  if (nextError) throw nextError;
  return response;
};

test("verifies an account with the matching email code", async () => {
  const user = createUser("482619");
  const response = await verifyCode("482619", user);

  assert.equal(response.statusCode, 200);
  assert.equal(user.emailVerified, true);
  assert.equal(user.emailVerificationTokenHash, undefined);
  assert.equal(user.emailVerificationExpires, undefined);
});

test("rejects an incorrect email code without verifying the account", async () => {
  const user = createUser("482619");
  const response = await verifyCode("123456", user);

  assert.equal(response.statusCode, 400);
  assert.equal(user.emailVerified, false);
});

test("rejects an expired email code", async () => {
  const user = createUser("482619");
  user.emailVerificationExpires = new Date(Date.now() - 1);
  const response = await verifyCode("482619", user);

  assert.equal(response.statusCode, 400);
  assert.equal(user.emailVerified, false);
});

test("rejects link-only verification requests", async () => {
  const response = {
    statusCode: 200,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  await authController.verifyEmail(
    { body: { token: "old-email-link-token" } },
    response,
    error => { throw error; }
  );

  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /code à 6 chiffres/i);
});
