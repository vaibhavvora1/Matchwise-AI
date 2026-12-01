import mongoose from "mongoose";

const appUsageSchema = new mongoose.Schema(
    {
        key: {
            type: String, // userId + UTC date for account quotas
            required: true,
        },
        type: {
            type: String, // e.g. "job_search_daily"
            required: true,
        },
        count: {
            type: Number,
            default: 0,
        },
        expiresAt: { type: Date, required: true },
    },
    { timestamps: true },
);

// One document per (key, type) pair — e.g. one per day per usage type
appUsageSchema.index({ key: 1, type: 1 }, { unique: true });
appUsageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AppUsage = mongoose.model("AppUsage", appUsageSchema);

export default AppUsage;
