const test = require("node:test");
const assert = require("node:assert/strict");

test("authentication routes load with real controller handlers", () => {
  const router = require("./authRoutes");
  const routes = router.stack
    .filter(layer => layer.route)
    .map(layer => ({ path: layer.route.path, method: Object.keys(layer.route.methods)[0] }));

  assert.deepEqual(routes, [
    { path: "/register", method: "post" },
    { path: "/login", method: "post" },
    { path: "/verify-email", method: "post" },
    { path: "/resend-verification", method: "post" },
    { path: "/forgot-password", method: "post" },
    { path: "/reset-password", method: "post" },
  ]);
});
