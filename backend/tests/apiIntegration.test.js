import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Duplex } from "node:stream";
import bcrypt from "bcrypt";

import app from "../src/app.js";
import usermodel from "../src/models/user.model.js";
import RefreshToken from "../src/models/refreshToken.model.js";
import BlacklistedAccessToken from "../src/models/blacklistedAccessToken.model.js";

const dispatchRequest = (method, url, { headers = {}, body = null } = {}) =>
  new Promise((resolve, reject) => {
    const rawBody = body ? JSON.stringify(body) : "";
    const socket = new Duplex({
      read() {},
      write(_chunk, _enc, cb) {
        cb();
      },
    });
    socket.remoteAddress = "127.0.0.1";

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = {
      host: "127.0.0.1:3000",
      ...(rawBody
        ? {
            "content-type": "application/json",
            "content-length": String(Buffer.byteLength(rawBody)),
          }
        : {}),
      ...Object.fromEntries(
        Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
      ),
    };
    if (rawBody) req.push(rawBody);
    req.push(null);

    const res = new http.ServerResponse(req);
    res.assignSocket(socket);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return origWrite(chunk, encoding, cb);
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== "function") {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const result = origEnd(chunk, encoding, cb);
      const raw = Buffer.concat(chunks).toString("utf8");
      const headerEnd = raw.indexOf("\r\n\r\n");
      const text = headerEnd > -1 ? raw.slice(headerEnd + 4) : raw;
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      const resHeaders = new Map(
        Object.entries(res.getHeaders()).map(([k, v]) => [k.toLowerCase(), v]),
      );
      resolve({
        status: res.statusCode,
        headers: resHeaders,
        text,
        json,
      });
      return result;
    };

    app(req, res, reject);
  });

test("Express app routes (/api, /api/health, CORS preflight, register, login, protected /api/user/profile)", async () => {
  process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-chars-long";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-at-least-32-chars-long";
  process.env.BCRYPT_SALT_ROUNDS = "10";

  const origFindOne = usermodel.findOne;
  const origFindById = usermodel.findById;
  const origFindByIdAndUpdate = usermodel.findByIdAndUpdate;
  const origSave = usermodel.prototype.save;
  const origTokenCreate = RefreshToken.create;
  const origBlacklistFindOne = BlacklistedAccessToken.findOne;

  let storedUser = null;

  try {
    // 1. Root, /api, and /api/health
    const rootRes = await dispatchRequest("GET", "/");
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.json.success, true);

    const apiRes = await dispatchRequest("GET", "/api");
    assert.equal(apiRes.status, 200);
    assert.equal(apiRes.json.status, "ok");

    const healthRes = await dispatchRequest("GET", "/api/health");
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.json.status, "ok");

    // 2. CORS preflight for Cloudflare Workers frontend origin
    const corsAllowedRes = await dispatchRequest("OPTIONS", "/api/auth/login", {
      headers: {
        Origin: "https://matchwise-ai.vrvora11.workers.dev",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Content-Type, Authorization",
      },
    });
    assert.equal(corsAllowedRes.status, 204);
    assert.equal(
      corsAllowedRes.headers.get("access-control-allow-origin"),
      "https://matchwise-ai.vrvora11.workers.dev",
    );
    assert.equal(
      corsAllowedRes.headers.get("access-control-allow-credentials"),
      "true",
    );

    // Untrusted origin must not receive Access-Control-Allow-Origin
    const corsBlockedRes = await dispatchRequest("OPTIONS", "/api/auth/login", {
      headers: {
        Origin: "https://evil.example.com",
        "Access-Control-Request-Method": "POST",
      },
    });
    assert.equal(corsBlockedRes.headers.get("access-control-allow-origin"), undefined);

    // Stub DB persistence for offline Express integration test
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
        role: "user",
        createdAt: new Date(),
        lastLoginAt: null,
        loginCount: 0,
        previousWork: [],
      };
      return storedUser;
    };
    usermodel.findById = () => ({
      select: (fields) => {
        if (
          typeof fields === "string" &&
          fields.includes("isActive") &&
          !fields.includes("username")
        ) {
          return {
            lean: async () => (storedUser ? { _id: storedUser._id, isActive: true } : null),
          };
        }
        return Promise.resolve(storedUser);
      },
    });
    usermodel.findByIdAndUpdate = () => Promise.resolve();
    RefreshToken.create = async (doc) => doc;
    BlacklistedAccessToken.findOne = () => ({ lean: async () => null });

    // 3. Register
    const regRes = await dispatchRequest("POST", "/api/auth/register", {
      headers: {
        Origin: "https://matchwise-ai.vrvora11.workers.dev",
      },
      body: {
        username: "WorkerTestUser",
        email: "worker.test@example.com",
        password: "Password123!",
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.json.success, true);
    assert.ok(regRes.json.accessToken);
    assert.equal(
      regRes.headers.get("access-control-allow-origin"),
      "https://matchwise-ai.vrvora11.workers.dev",
    );

    // 4. Login
    const loginRes = await dispatchRequest("POST", "/api/auth/login", {
      headers: {
        Origin: "https://matchwise-ai.vrvora11.workers.dev",
      },
      body: {
        email: "worker.test@example.com",
        password: "Password123!",
      },
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.json.success, true);
    assert.ok(loginRes.json.accessToken);
    assert.ok(await bcrypt.compare("Password123!", storedUser.password));

    // 5. Protected route (/api/user/profile)
    const unauthProfile = await dispatchRequest("GET", "/api/user/profile");
    assert.equal(unauthProfile.status, 401);

    const authProfile = await dispatchRequest("GET", "/api/user/profile", {
      headers: {
        Authorization: `Bearer ${loginRes.json.accessToken}`,
        Origin: "https://matchwise-ai.vrvora11.workers.dev",
      },
    });
    assert.equal(authProfile.status, 200);
    assert.equal(authProfile.json.success, true);
    assert.equal(authProfile.json.user.email, "worker.test@example.com");
  } finally {
    usermodel.findOne = origFindOne;
    usermodel.findById = origFindById;
    usermodel.findByIdAndUpdate = origFindByIdAndUpdate;
    usermodel.prototype.save = origSave;
    RefreshToken.create = origTokenCreate;
    BlacklistedAccessToken.findOne = origBlacklistFindOne;
  }
});
