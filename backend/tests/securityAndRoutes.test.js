import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";

import validateRequest from "../src/middleware/validate.middleware.js";
import authMiddleware from "../src/middleware/auth.middleware.js";
import { generateAccessToken } from "../src/utils/token.utils.js";
import {
  getHistoryItemController,
  deleteHistoryItemController,
} from "../src/controllers/history.controller.js";
import { createContactController } from "../src/controllers/contact.controller.js";
import AnalysisHistory from "../src/models/analysisHistory.model.js";
import ContactMessage from "../src/models/contactMessage.model.js";
import BlacklistedAccessToken from "../src/models/blacklistedAccessToken.model.js";
import usermodel from "../src/models/user.model.js";

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

test("validateRequest returns 400 with Zod v4 issues instead of crashing", () => {
  const schema = z.object({
    jobDescription: z.string().trim().min(1, "Job description is required."),
  });
  const middleware = validateRequest(schema);
  const req = { body: { jobDescription: "" } };
  const res = createMockRes();
  let nextCalled = false;

  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.errors[0].path, "jobDescription");
});

test("history controllers reject invalid ObjectIds and scope queries to req.user.id (IDOR protection)", async () => {
  const badReq = { user: { id: "507f1f77bcf86cd799439011" }, params: { id: "not-an-id" } };
  const badRes = createMockRes();
  await getHistoryItemController(badReq, badRes);
  assert.equal(badRes.statusCode, 400);
  assert.equal(badRes.body.code, "INVALID_ID");

  const origFindOne = AnalysisHistory.findOne;
  const origFindOneAndDelete = AnalysisHistory.findOneAndDelete;
  let capturedFilter = null;
  try {
    AnalysisHistory.findOne = (filter) => {
      capturedFilter = filter;
      return { lean: async () => null };
    };
    AnalysisHistory.findOneAndDelete = async (filter) => {
      capturedFilter = filter;
      return null;
    };

    const req = {
      user: { id: "507f1f77bcf86cd799439011" },
      params: { id: "507f1f77bcf86cd799439099" },
    };
    const res1 = createMockRes();
    await getHistoryItemController(req, res1);
    assert.equal(res1.statusCode, 404);
    assert.deepEqual(capturedFilter, {
      _id: "507f1f77bcf86cd799439099",
      userId: "507f1f77bcf86cd799439011",
    });

    const res2 = createMockRes();
    await deleteHistoryItemController(req, res2);
    assert.equal(res2.statusCode, 404);
    assert.deepEqual(capturedFilter, {
      _id: "507f1f77bcf86cd799439099",
      userId: "507f1f77bcf86cd799439011",
    });
  } finally {
    AnalysisHistory.findOne = origFindOne;
    AnalysisHistory.findOneAndDelete = origFindOneAndDelete;
  }
});

test("authMiddleware rejects missing tokens, blacklisted tokens, and disabled accounts", async () => {
  process.env.JWT_ACCESS_SECRET = "test-access-secret-at-least-32-chars-long";

  // Missing header -> 401
  const resMissing = createMockRes();
  await authMiddleware({ headers: {} }, resMissing, () => {});
  assert.equal(resMissing.statusCode, 401);

  const token = generateAccessToken({
    _id: "507f1f77bcf86cd799439011",
    username: "alice",
    email: "alice@example.com",
  });

  const origBlacklistFind = BlacklistedAccessToken.findOne;
  const origUserFindById = usermodel.findById;
  try {
    // Blacklisted token -> 401
    BlacklistedAccessToken.findOne = () => ({ lean: async () => ({ jti: "revoked" }) });
    const resRevoked = createMockRes();
    await authMiddleware(
      { headers: { authorization: `Bearer ${token}` } },
      resRevoked,
      () => {},
    );
    assert.equal(resRevoked.statusCode, 401);
    assert.equal(resRevoked.body.code, "ACCESS_TOKEN_REVOKED");

    // Disabled account -> 403
    BlacklistedAccessToken.findOne = () => ({ lean: async () => null });
    usermodel.findById = () => ({
      select: () => ({ lean: async () => ({ _id: "507f1f77bcf86cd799439011", isActive: false }) }),
    });
    const resDisabled = createMockRes();
    await authMiddleware(
      { headers: { authorization: `Bearer ${token}` } },
      resDisabled,
      () => {},
    );
    assert.equal(resDisabled.statusCode, 403);
    assert.equal(resDisabled.body.code, "ACCOUNT_DISABLED");
  } finally {
    BlacklistedAccessToken.findOne = origBlacklistFind;
    usermodel.findById = origUserFindById;
  }
});

test("createContactController validates, prevents duplicates, and persists to MongoDB", async () => {
  const badRes = createMockRes();
  await createContactController(
    { body: { name: "A", email: "bad", message: "short" } },
    badRes,
  );
  assert.equal(badRes.statusCode, 400);
  assert.equal(badRes.body.code, "VALIDATION_ERROR");

  const origFindOne = ContactMessage.findOne;
  const origCreate = ContactMessage.create;
  try {
    let createdDoc = null;
    ContactMessage.findOne = () => ({ select: () => ({ lean: async () => null }) });
    ContactMessage.create = async (doc) => {
      createdDoc = { _id: "507f1f77bcf86cd799439055", createdAt: new Date(), ...doc };
      return createdDoc;
    };

    const req = {
      body: {
        name: "Alice Smith",
        email: "Alice@Example.com",
        subject: "ATS Score Question",
        message: "How does the ATS compatibility score calculate keyword matches?",
      },
      headers: {},
    };
    const res = createMockRes();
    await createContactController(req, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.success, true);
    assert.equal(createdDoc.email, "alice@example.com");

    // Duplicate within 2-min window -> 409
    ContactMessage.findOne = () => ({
      select: () => ({ lean: async () => ({ _id: "507f1f77bcf86cd799439055" }) }),
    });
    const dupRes = createMockRes();
    await createContactController(req, dupRes);
    assert.equal(dupRes.statusCode, 409);
    assert.equal(dupRes.body.code, "DUPLICATE_CONTACT");
  } finally {
    ContactMessage.findOne = origFindOne;
    ContactMessage.create = origCreate;
  }
});
