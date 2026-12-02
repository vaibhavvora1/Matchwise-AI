import test from "node:test";
import assert from "node:assert/strict";

import {
  registerUsercontroller,
  loginUsercontroller,
} from "../src/controllers/auth.controller.js";
import usermodel from "../src/models/user.model.js";
import RefreshToken from "../src/models/refreshToken.model.js";

const createMockRes = () => ({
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
});

test("Registration & Login validation, 409 duplicate handling, and existing account login", async () => {
  process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-chars-long";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-chars-long";
  process.env.BCRYPT_SALT_ROUNDS = "10";

  const origFindOne = usermodel.findOne;
  const origSave = usermodel.prototype.save;
  const origFindByIdAndUpdate = usermodel.findByIdAndUpdate;
  const origTokenCreate = RefreshToken.create;

  let storedUser = null;

  try {
    usermodel.findOne = (query) => ({
      select: async () => {
        if (!storedUser) return null;
        if (query?.$or) {
          for (const cond of query.$or) {
            if (cond.email && typeof cond.email === "string" && cond.email === storedUser.email) {
              return storedUser;
            }
            if (cond.email?.$regex && new RegExp(cond.email.$regex, cond.email.$options).test(storedUser.email)) {
              return storedUser;
            }
            if (cond.username && cond.username === storedUser.username) {
              return storedUser;
            }
          }
          return null;
        }
        return query?.email === storedUser.email ? storedUser : null;
      },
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
    usermodel.findByIdAndUpdate = () => Promise.resolve();
    RefreshToken.create = async (doc) => doc;

    // 1. Missing required fields -> 400
    const missingRes = createMockRes();
    await registerUsercontroller({ body: { email: "a@b.com" }, headers: {} }, missingRes);
    assert.equal(missingRes.statusCode, 400);
    assert.equal(missingRes.body.code, "VALIDATION_ERROR");

    // 2. Invalid email format -> 400
    const invalidEmailRes = createMockRes();
    await registerUsercontroller(
      { body: { username: "newuser", email: "invalid-email", password: "Password123!" }, headers: {} },
      invalidEmailRes,
    );
    assert.equal(invalidEmailRes.statusCode, 400);
    assert.equal(invalidEmailRes.body.code, "VALIDATION_ERROR");

    // 3. New test email -> 201
    const regRes = createMockRes();
    await registerUsercontroller(
      { body: { username: "NewUser1", email: "NewUser1@Example.com", password: "Password123!" }, headers: {} },
      regRes,
    );
    assert.equal(regRes.statusCode, 201);
    assert.equal(regRes.body.user.email, "newuser1@example.com");

    // 4. Existing email (mixed case) -> 409 EMAIL_EXISTS
    const dupEmailRes = createMockRes();
    await registerUsercontroller(
      { body: { username: "DifferentName", email: "newuser1@example.com", password: "Password123!" }, headers: {} },
      dupEmailRes,
    );
    assert.equal(dupEmailRes.statusCode, 409);
    assert.equal(dupEmailRes.body.code, "EMAIL_EXISTS");
    assert.match(dupEmailRes.body.message, /email already exists/i);

    // 5. Existing username -> 409 USERNAME_EXISTS
    const dupUserRes = createMockRes();
    await registerUsercontroller(
      { body: { username: "NewUser1", email: "other@example.com", password: "Password123!" }, headers: {} },
      dupUserRes,
    );
    assert.equal(dupUserRes.statusCode, 409);
    assert.equal(dupUserRes.body.code, "USERNAME_EXISTS");
    assert.match(dupUserRes.body.message, /username is already taken/i);

    // 6. Login with existing account -> 200
    const loginRes = createMockRes();
    await loginUsercontroller(
      { body: { email: "NewUser1@Example.com", password: "Password123!" }, headers: {} },
      loginRes,
    );
    assert.equal(loginRes.statusCode, 200);
    assert.ok(loginRes.body.accessToken);
  } finally {
    usermodel.findOne = origFindOne;
    usermodel.prototype.save = origSave;
    usermodel.findByIdAndUpdate = origFindByIdAndUpdate;
    RefreshToken.create = origTokenCreate;
  }
});
