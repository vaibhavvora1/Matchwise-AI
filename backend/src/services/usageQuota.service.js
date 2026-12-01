import AppUsage from "../models/appUsage.model.js";

const QUOTA_LIMITS = Object.freeze({
  career_ai_daily: 10,
  job_search_daily: 10,
});

export const reserveDailyUsage = async (userId, type) => {
  const limit = QUOTA_LIMITS[type];
  if (!limit) throw new Error("Unknown daily quota type.");

  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const key = `${userId}:${day}`;
  const expiresAt = new Date(Date.UTC(
    now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 35,
  ));

  try {
    await AppUsage.updateOne(
      { key, type },
      { $setOnInsert: { count: 0, expiresAt } },
      { upsert: true },
    );
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }

  const usage = await AppUsage.findOneAndUpdate(
    { key, type, count: { $lt: limit } },
    { $inc: { count: 1 }, $set: { expiresAt } },
    { new: true, lean: true },
  );

  if (usage) return { allowed: true, remaining: Math.max(0, limit - usage.count), day };
  return { allowed: false, remaining: 0, day };
};

export const releaseDailyUsage = async (userId, type, day = new Date().toISOString().slice(0, 10)) => {
  await AppUsage.updateOne(
    { key: `${userId}:${day}`, type, count: { $gt: 0 } },
    { $inc: { count: -1 } },
  );
};

export const dailyUsageLimiter = (type) => async (req, res, next) => {
  try {
    const quota = await reserveDailyUsage(req.user.id, type);
    if (!quota.allowed) {
      return res.status(429).json({
        success: false,
        message: "You have reached today's limit. Please try again tomorrow.",
        code: "DAILY_QUOTA_EXCEEDED",
      });
    }
    return next();
  } catch (error) {
    console.error("[Quota] Daily usage reservation failed:", error?.name || "Error");
    return res.status(503).json({ success: false, message: "Usage limits are temporarily unavailable." });
  }
};
