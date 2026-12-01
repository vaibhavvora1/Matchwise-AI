import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";

import {
  buildWelcomeEmail,
  sendWelcomeEmail,
  sendFeedbackNotification,
  resetEmailTransporter,
} from "../src/services/email.service.js";
import {
  registerUsercontroller,
  loginUsercontroller,
} from "../src/controllers/auth.controller.js";
import usermodel from "../src/models/user.model.js";
import RefreshToken from "../src/models/refreshToken.model.js";

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, options) {
      this.cookies[name] = { value, options };
      return this;
    },
    clearCookie(name) {
      delete this.cookies[name];
      return this;
    },
  };
  return res;
};

test("buildWelcomeEmail renders MatchWise AI branding, dynamic name, and required sections", () => {
  const { subject, text, html } = buildWelcomeEmail({
    user: { username: "Alice <Dev>", email: "alice@example.com" },
  });

  assert.equal(subject, "Welcome to MatchWise AI!");
  assert.match(text, /Welcome to MatchWise AI, Alice <Dev>!/);
  assert.match(html, /Welcome to MatchWise AI, Alice &lt;Dev&gt;!/);
  assert.ok(!html.includes("<Dev>"), "HTML must escape user-supplied characters");
  assert.match(html, /Thank you for registering/i);
  assert.match(html, /Resume Analysis/i);
  assert.match(html, /Skill Gap Analysis/i);
  assert.match(html, /Interview Preparation/i);
  assert.match(html, /Team MatchWise AI/);
});

test("sendWelcomeEmail delivers to the registered user's email with expected payload", async () => {
  const sentPayloads = [];
  const mockTransporter = {
    async sendMail(mailOptions) {
      sentPayloads.push(mailOptions);
      return { accepted: [mailOptions.to], messageId: "msg-123" };
    },
  };

  process.env.SMTP_USER = "sender@example.com";
  const result = await sendWelcomeEmail({
    user: { username: "Vaibhav", email: "  Vaibhav@Example.COM " },
    transporterOverride: mockTransporter,
  });

  assert.equal(result.accepted.length, 1);
  assert.equal(sentPayloads.length, 1);
  assert.equal(sentPayloads[0].to, "vaibhav@example.com");
  assert.equal(sentPayloads[0].subject, "Welcome to MatchWise AI!");
  assert.equal(sentPayloads[0].disableFileAccess, true);
  assert.equal(sentPayloads[0].disableUrlAccess, true);
  assert.match(sentPayloads[0].html, /Welcome to MatchWise AI, Vaibhav!/);
});

test("sendWelcomeEmail rejects invalid recipient email without invoking SMTP", async () => {
  let called = false;
  const mockTransporter = {
    async sendMail() {
      called = true;
      return { accepted: [] };
    },
  };

  await assert.rejects(
    () =>
      sendWelcomeEmail({
        user: { username: "BadUser", email: "not-an-email" },
        transporterOverride: mockTransporter,
      }),
    (err) => err.code === "INVALID_RECIPIENT_EMAIL",
  );
  assert.equal(called, false);
});

test("sendWelcomeEmail surfaces SMTP rejection and unaccepted recipient errors", async () => {
  const failingTransporter = {
    async sendMail() {
      const err = new Error("Invalid login");
      err.code = "EAUTH";
      throw err;
    },
  };

  await assert.rejects(
    () =>
      sendWelcomeEmail({
        user: { username: "Bob", email: "bob@example.com" },
        transporterOverride: failingTransporter,
      }),
    (err) => err.code === "EAUTH",
  );

  const unacceptedTransporter = {
    async sendMail() {
      return { accepted: [] };
    },
  };

  await assert.rejects(
    () =>
      sendWelcomeEmail({
        user: { username: "Bob", email: "bob@example.com" },
        transporterOverride: unacceptedTransporter,
      }),
    (err) => err.code === "WELCOME_EMAIL_NOT_ACCEPTED",
  );
});

test("sendFeedbackNotification still works via the shared email service", async () => {
  process.env.FEEDBACK_RECEIVER_EMAIL = "team@example.com";
  process.env.SMTP_USER = "sender@example.com";

  const sentPayloads = [];
  const mockTransporter = {
    async sendMail(mailOptions) {
      sentPayloads.push(mailOptions);
      return { accepted: [mailOptions.to] };
    },
  };

  const result = await sendFeedbackNotification({
    feedback: {
      _id: "fb-1",
      rating: 5,
      type: "feature",
      message: "Great ATS tool!",
      createdAt: new Date("2026-12-01T00:00:00Z"),
    },
    user: { _id: "u-1", username: "Alice", email: "alice@example.com" },
    transporterOverride: mockTransporter,
  });

  assert.equal(result.accepted[0], "team@example.com");
  assert.equal(sentPayloads[0].to, "team@example.com");
});

test("registerUsercontroller succeeds even if SMTP fails, avoids duplicates on retry, and loginUsercontroller works", async () => {
  process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-chars-long";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-chars-long";
  process.env.BCRYPT_SALT_ROUNDS = "10";
  delete process.env.SMTP_HOST;
  delete process.env.SMTP_PORT;
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;
  resetEmailTransporter();

  const origFindOne = usermodel.findOne;
  const origSave = usermodel.prototype.save;
  const origTokenCreate = RefreshToken.create;

  let storedUser = null;

  try {
    usermodel.findOne = () => ({
      select: async () => storedUser,
    });
    usermodel.prototype.save = async function () {
      storedUser = {
        _id: "507f1f77bcf86cd799439011",
        username: this.username,
        email: this.email,
        password: this.password,
        isActive: true,
      };
      return storedUser;
    };
    RefreshToken.create = async (doc) => doc;

    // 1. Successful registration even when SMTP is not configured / fails
    const regReq = {
      body: {
        username: "JaneDoe",
        email: "Jane.Doe@Example.COM",
        password: "Password123!",
      },
      headers: {},
    };
    const regRes = createMockRes();
    await registerUsercontroller(regReq, regRes);

    assert.equal(regRes.statusCode, 201);
    assert.equal(regRes.body.success, true);
    assert.equal(regRes.body.user.email, "jane.doe@example.com");
    assert.ok(regRes.body.accessToken);
    assert.ok(regRes.cookies["refresh-token"]);

    // 2. Retried registration returns 409 and does not re-create user or re-send welcome email
    const retryRes = createMockRes();
    await registerUsercontroller(regReq, retryRes);
    assert.equal(retryRes.statusCode, 409);
    assert.equal(retryRes.body.code, "USER_EXISTS");

    // 3. Login still works for the registered user
    const loginReq = {
      body: {
        email: "  JANE.DOE@example.com ",
        password: "Password123!",
      },
      headers: {},
    };
    const loginRes = createMockRes();
    // Avoid background findByIdAndUpdate hitting real DB
    const origFindByIdAndUpdate = usermodel.findByIdAndUpdate;
    usermodel.findByIdAndUpdate = () => Promise.resolve();
    try {
      await loginUsercontroller(loginReq, loginRes);
    } finally {
      usermodel.findByIdAndUpdate = origFindByIdAndUpdate;
    }

    assert.equal(loginRes.statusCode, 200);
    assert.equal(loginRes.body.success, true);
    assert.equal(loginRes.body.user.email, "jane.doe@example.com");
    assert.ok(loginRes.body.accessToken);
    assert.ok(await bcrypt.compare("Password123!", storedUser.password));
  } finally {
    usermodel.findOne = origFindOne;
    usermodel.prototype.save = origSave;
    RefreshToken.create = origTokenCreate;
  }
});
