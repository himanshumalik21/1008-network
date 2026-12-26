const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

process.env.COMMUNITY_SECRET = crypto.randomBytes(32).toString("hex");
process.env.COMMUNITY_ORIGIN = "https://www.1008.network";

const shared = require("../.tmp-test/shared.js");
const security = require("../.tmp-test/security.js");
const password = require("../.tmp-test/password.js");
const remembered = require("../.tmp-test/rememberedProfile.js");

test("password validation & scrypt hashing work cleanly", async () => {
  assert.throws(() => password.passwordInput("sh0rt!1", true, "a@b.com"), /8–256/);
  assert.throws(() => password.passwordInput("alphanum8", true, "a@b.com"), /8–256/);
  assert.throws(() => password.passwordInput("!@#$%^&*", true, "a@b.com"), /8–256/);
  assert.throws(() => password.passwordInput("password1234!", true, "a@b.com"), /8–256/);
  assert.throws(() => password.passwordInput("founder@1008.in", true, "founder@1008.in"), /8–256/);

  const valid = password.passwordInput("abc1234!", true, "founder@1008.in");
  assert.equal(password.passwordInput("legacy10pass", false), "legacy10pass");
  const hash = await password.hashPassword(valid);
  assert.equal(await password.verifyPassword(valid, hash), true);
  assert.equal(await password.verifyPassword("wrong-password-123", hash), false);
});

test("AES-GCM seal and unseal verify context and detect tampering", () => {
  const sealed = security.seal("Secret founder note", "post:123:body");
  assert.equal(security.unseal(sealed, "post:123:body"), "Secret founder note");
  assert.throws(() => security.unseal(sealed, "post:999:body"));
  const tampered = sealed.slice(0, -4) + "AAAA";
  assert.throws(() => security.unseal(tampered, "post:123:body"));
});

test("moderation allows legitimate business links and avoids unfair strikes", () => {
  assert.equal(security.moderationCheck("Check out our SaaS tool at https://example.in and our AI demo."), null);
  assert.equal(security.moderationCheck("Mentioning Perplexity.ai or Node.js in technical hiring."), null);

  const shortener = security.moderationCheck("Apply here bit.ly/my-link right now");
  assert.ok(shortener);
  assert.equal(shortener.strike, false);

  const scam = security.moderationCheck("Guaranteed returns 10x crypto airdrop join now");
  assert.ok(scam);
  assert.equal(scam.strike, true);
});

test("mentions, hashtags, URLs, and profile completion helpers", () => {
  assert.deepEqual(security.extractMentions("Thanks @founder_one and @cto2 for helping @founder_one"), ["founder_one", "cto2"]);
  assert.deepEqual(shared.parseHashtags("#SaaS fintech, GTM"), ["saas", "fintech", "gtm"]);
  assert.equal(security.cleanOptionalUrl("linkedin.com/in/test", "LinkedIn"), "https://linkedin.com/in/test");
  assert.throws(() => security.cleanOptionalUrl("javascript:alert(1)", "Website"));
  assert.equal(shared.profileCompletionPercent({ name: "Test", username: "test_1", skills: ["GTM"] }), 38);
  assert.equal(shared.isMemberRole("ADMIN"), true);
  assert.equal(shared.isIntent("SEEKING"), true);
  assert.equal(shared.isVisibility("MEMBERS_ONLY"), true);
});

test("remembered browser profile saves, isolates users, and clears cleanly", () => {
  const store = new Map();
  global.window = {
    localStorage: {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, val) => store.set(key, String(val)),
      removeItem: (key) => store.delete(key),
    },
  };

  try {
    assert.equal(remembered.readRememberedProfile(), null);

    remembered.saveRememberedProfile({
      name: "Aarav Sharma",
      username: "aarav",
      email: "aarav@1008.in",
      headline: "Founder & CTO",
    });
    assert.deepEqual(remembered.readRememberedProfile(), {
      name: "Aarav Sharma",
      username: "aarav",
      email: "aarav@1008.in",
      headline: "Founder & CTO",
    });

    // Preserves email when updating the same profile without re-passing email
    remembered.saveRememberedProfile({ name: "Aarav S.", username: "aarav" });
    assert.equal(remembered.readRememberedProfile()?.email, "aarav@1008.in");

    // Isolates email/headline when a different user signs in on the same browser
    remembered.saveRememberedProfile({ name: "Maya Verma", username: "maya" });
    assert.deepEqual(remembered.readRememberedProfile(), {
      name: "Maya Verma",
      username: "maya",
      email: undefined,
      headline: null,
    });

    // Handles malformed stored JSON gracefully and clears cleanly
    store.set("1008-remembered-profile", "{not-json");
    assert.equal(remembered.readRememberedProfile(), null);
    remembered.clearRememberedProfile();
    assert.equal(store.has("1008-remembered-profile"), false);
  } finally {
    delete global.window;
  }
});

test("requestAddress resolves trusted Vercel headers cleanly", () => {
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = "1";
  try {
    const h1 = new Headers({ "x-vercel-forwarded-for": "203.0.113.9, 10.0.0.1" });
    assert.equal(security.requestAddress(h1), "203.0.113.9");
    const h2 = new Headers({ "x-real-ip": "198.51.100.42" });
    assert.equal(security.requestAddress(h2), "198.51.100.42");
    const h3 = new Headers({ "x-forwarded-for": "1.2.3.4" });
    assert.equal(security.requestAddress(h3), "shared");
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  }
});

test("45-day post retention cutoff computes exact boundary", () => {
  assert.equal(shared.POST_RETENTION_DAYS, 45);
  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  const cutoff = shared.activePostCutoff(now);
  assert.equal(now - cutoff.getTime(), 45 * 86_400_000);
});
