import nodemailer from "nodemailer";

const FEEDBACK_TYPE_LABELS = {
  general: "General Feedback",
  bug: "Bug Report",
  feature: "Feature Request",
  ui_ux: "UI/UX Feedback",
  job_matching: "Job Matching Feedback",
  resume: "Resume Feedback",
  interview: "Interview Feedback",
  other: "Other",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const requiredSmtpSettings = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
];

let cachedTransporter = null;
let cachedTransporterKey = null;

export const getSmtpConfig = ({ requireFeedbackReceiver = false } = {}) => {
  const requiredKeys = requireFeedbackReceiver
    ? [...requiredSmtpSettings, "FEEDBACK_RECEIVER_EMAIL"]
    : requiredSmtpSettings;

  const missing = requiredKeys.filter((name) => !process.env[name]?.trim());
  const port = Number(process.env.SMTP_PORT);
  const secureValue = process.env.SMTP_SECURE?.trim().toLowerCase();

  if (
    missing.length > 0 ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    (secureValue && !["true", "false"].includes(secureValue))
  ) {
    const error = new Error("Email configuration is incomplete.");
    error.code = requireFeedbackReceiver
      ? "FEEDBACK_EMAIL_CONFIG_INVALID"
      : "EMAIL_CONFIG_INVALID";
    throw error;
  }

  const secure = secureValue ? secureValue === "true" : port === 465;

  return {
    host: process.env.SMTP_HOST.trim(),
    port,
    secure,
    requireTLS: !secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  };
};

const getTransporter = (config) => {
  const key = `${config.host}:${config.port}:${config.secure}:${config.auth.user}`;
  if (!cachedTransporter || cachedTransporterKey !== key) {
    cachedTransporter = nodemailer.createTransport(config);
    cachedTransporterKey = key;
  }
  return cachedTransporter;
};

export const resetEmailTransporter = () => {
  cachedTransporter = null;
  cachedTransporterKey = null;
};

export function buildWelcomeEmail({ user }) {
  const rawName = String(user?.username || "").trim() || "there";
  const safeName = escapeHtml(rawName);
  const subject = "Welcome to MatchWise AI!";

  const text = [
    `Welcome to MatchWise AI, ${rawName}!`,
    "",
    "Thank you for registering with MatchWise AI. Your account is ready, and we're excited to help you take the next step in your career.",
    "",
    "MatchWise AI is your intelligent career preparation platform, designed to help you tailor your resume, uncover skill gaps, and walk into interviews with confidence.",
    "",
    "What you can do with MatchWise AI:",
    "- Resume Analysis & ATS Optimization: Upload your resume and target job description to get an ATS compatibility score, keyword insights, and an optimized resume.",
    "- Skill Gap Analysis: Identify missing technical and role-specific skills compared to your target job requirements so you know exactly what to focus on.",
    "- Interview Preparation: Generate personalized interview questions, interviewer intent breakdowns, model answers, and a structured preparation roadmap.",
    "",
    "Warm regards,",
    "Team MatchWise AI",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Welcome to MatchWise AI!</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f5f7;color:#172033;font-family:Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f7;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 28px;background:#172033;color:#ffffff;">
                <div style="font-size:12px;font-weight:700;letter-spacing:1.6px;color:#fbbf24;text-transform:uppercase;">MatchWise AI</div>
                <h1 style="margin:12px 0 0;font-size:26px;line-height:1.25;font-weight:700;color:#ffffff;">Welcome to MatchWise AI, ${safeName}!</h1>
                <p style="margin:10px 0 0;color:#d1d5db;font-size:15px;line-height:1.5;">Thank you for registering with us. Your account is all set and ready to go.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 12px;">
                <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#374151;">
                  MatchWise AI helps job seekers stand out by turning your resume and target job descriptions into actionable career insights, tailored optimizations, and focused interview prep.
                </p>

                <div style="margin:24px 0 12px;color:#6b7280;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;">
                  What You Can Explore
                </div>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0 12px;">
                  <tr>
                    <td style="padding:16px 18px;background:#f9fafb;border:1px solid #e5e7eb;border-left:4px solid #f59e0b;border-radius:10px;">
                      <div style="font-size:15px;font-weight:700;color:#172033;margin-bottom:4px;">Resume Analysis &amp; ATS Optimization</div>
                      <div style="font-size:14px;line-height:1.55;color:#4b5563;">Evaluate how well your resume matches a job description, uncover keyword alignment, and generate an ATS-friendly resume.</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:16px 18px;background:#f9fafb;border:1px solid #e5e7eb;border-left:4px solid #f59e0b;border-radius:10px;">
                      <div style="font-size:15px;font-weight:700;color:#172033;margin-bottom:4px;">Skill Gap Analysis</div>
                      <div style="font-size:14px;line-height:1.55;color:#4b5563;">Spot missing technical and role-specific skills early so you can target your learning and highlight your strongest qualifications.</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:16px 18px;background:#f9fafb;border:1px solid #e5e7eb;border-left:4px solid #f59e0b;border-radius:10px;">
                      <div style="font-size:15px;font-weight:700;color:#172033;margin-bottom:4px;">Interview Preparation</div>
                      <div style="font-size:14px;line-height:1.55;color:#4b5563;">Practice with role-specific technical and behavioral questions, interviewer intent notes, and a structured preparation plan.</div>
                    </td>
                  </tr>
                </table>

                <p style="margin:20px 0 8px;font-size:15px;line-height:1.65;color:#374151;">
                  We're glad to have you with us and wish you the very best in your job search.
                </p>
                <p style="margin:16px 0 20px;font-size:15px;line-height:1.6;color:#172033;font-weight:700;">
                  Warm regards,<br>
                  <span style="color:#d97706;">Team MatchWise AI</span>
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px 24px;color:#6b7280;font-size:12px;line-height:1.5;border-top:1px solid #eef0f3;background:#fafafa;">
                You received this email because you created an account on MatchWise AI.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function sendWelcomeEmail({ user, transporterOverride = null } = {}) {
  const recipientEmail = String(user?.email || "").trim().toLowerCase();
  if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
    const error = new Error("Invalid recipient email address.");
    error.code = "INVALID_RECIPIENT_EMAIL";
    throw error;
  }

  const config = transporterOverride ? null : getSmtpConfig({ requireFeedbackReceiver: false });
  const transporter = transporterOverride || getTransporter(config);
  const { subject, text, html } = buildWelcomeEmail({ user });
  const fromAddress =
    process.env.SMTP_FROM_EMAIL?.trim() ||
    config?.auth?.user ||
    process.env.SMTP_USER?.trim();

  const result = await transporter.sendMail({
    from: {
      name: "MatchWise AI",
      address: fromAddress,
    },
    to: recipientEmail,
    subject,
    text,
    html,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  if (!Array.isArray(result?.accepted) || result.accepted.length === 0) {
    const error = new Error("SMTP did not accept the welcome email.");
    error.code = "WELCOME_EMAIL_NOT_ACCEPTED";
    throw error;
  }

  return result;
}

export function buildFeedbackNotification({ feedback, user }) {
  const category = FEEDBACK_TYPE_LABELS[feedback.type] || feedback.type;
  const submittedAt = new Date(feedback.createdAt);
  const submittedAtIso = submittedAt.toISOString();
  const submittedAtDisplay = `${new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "long",
    timeZone: "UTC",
  }).format(submittedAt)} (UTC)`;
  const rating = Number(feedback.rating);
  const stars = `${"★".repeat(rating)}${"☆".repeat(5 - rating)}`;
  const username = user?.username || "Anonymous visitor";
  const email = user?.email || "Not provided";
  const userId = user?._id ? String(user._id) : "Not associated with an account";
  const feedbackId = String(feedback._id);
  const safe = {
    category: escapeHtml(category),
    createdAt: escapeHtml(submittedAtDisplay),
    createdAtIso: escapeHtml(submittedAtIso),
    email: escapeHtml(email),
    feedbackId: escapeHtml(feedbackId),
    message: escapeHtml(feedback.message),
    rating: escapeHtml(`${rating} / 5`),
    stars: escapeHtml(stars),
    userId: escapeHtml(userId),
    username: escapeHtml(username),
  };

  const subject = `[MatchWise AI] New ${rating}-star ${category} submission`;
  const text = [
    "New MatchWise AI feedback submission",
    `Feedback ID: ${feedbackId}`,
    `Rating: ${rating} / 5`,
    `Category: ${category}`,
    `Name: ${username}`,
    `Email: ${email}`,
    `User ID: ${userId}`,
    `Submitted: ${submittedAtDisplay} (${submittedAtIso})`,
    "",
    "Message:",
    feedback.message,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
  <body style="margin:0;background:#f4f5f7;color:#172033;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5f7;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
          <tr><td style="padding:28px 32px;background:#172033;color:#ffffff;">
            <div style="font-size:13px;font-weight:700;letter-spacing:1.4px;color:#fbbf24;text-transform:uppercase;">MatchWise AI</div>
            <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;">New feedback received</h1>
            <p style="margin:8px 0 0;color:#d1d5db;font-size:14px;">A user shared feedback with your team.</p>
          </td></tr>
          <tr><td style="padding:28px 32px 12px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
              <tr><td style="padding:12px 0;border-bottom:1px solid #eef0f3;color:#6b7280;width:150px;">Rating</td><td style="padding:12px 0;border-bottom:1px solid #eef0f3;font-weight:700;">${safe.rating} <span style="color:#d97706;letter-spacing:2px;">${safe.stars}</span></td></tr>
              <tr><td style="padding:12px 0;border-bottom:1px solid #eef0f3;color:#6b7280;">Category</td><td style="padding:12px 0;border-bottom:1px solid #eef0f3;font-weight:700;">${safe.category}</td></tr>
              <tr><td style="padding:12px 0;border-bottom:1px solid #eef0f3;color:#6b7280;">Name</td><td style="padding:12px 0;border-bottom:1px solid #eef0f3;">${safe.username}</td></tr>
              <tr><td style="padding:12px 0;border-bottom:1px solid #eef0f3;color:#6b7280;">Email</td><td style="padding:12px 0;border-bottom:1px solid #eef0f3;">${safe.email}</td></tr>
              <tr><td style="padding:12px 0;border-bottom:1px solid #eef0f3;color:#6b7280;">User ID</td><td style="padding:12px 0;border-bottom:1px solid #eef0f3;font-size:13px;">${safe.userId}</td></tr>
              <tr><td style="padding:12px 0;border-bottom:1px solid #eef0f3;color:#6b7280;">Submitted</td><td style="padding:12px 0;border-bottom:1px solid #eef0f3;">${safe.createdAt}<br><span style="color:#6b7280;font-size:12px;">${safe.createdAtIso}</span></td></tr>
            </table>
            <div style="margin:24px 0 8px;color:#6b7280;font-size:13px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;">Feedback message</div>
            <div style="padding:18px;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;">${safe.message}</div>
            <div style="margin:20px 0 0;color:#6b7280;font-size:12px;">Feedback ID: ${safe.feedbackId}</div>
          </td></tr>
          <tr><td style="padding:20px 32px 26px;color:#6b7280;font-size:12px;border-top:1px solid #eef0f3;">This notification was sent by the MatchWise AI feedback form.</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function sendFeedbackNotification({ feedback, user, transporterOverride = null }) {
  const config = transporterOverride
    ? null
    : getSmtpConfig({ requireFeedbackReceiver: true });
  const receiverEmail = process.env.FEEDBACK_RECEIVER_EMAIL?.trim();
  if (!receiverEmail) {
    const error = new Error("Feedback receiver email is not configured.");
    error.code = "FEEDBACK_EMAIL_CONFIG_INVALID";
    throw error;
  }

  const { subject, text, html } = buildFeedbackNotification({ feedback, user });
  const transporter = transporterOverride || getTransporter(config);
  const fromAddress =
    process.env.SMTP_FROM_EMAIL?.trim() ||
    config?.auth?.user ||
    process.env.SMTP_USER?.trim();

  const result = await transporter.sendMail({
    from: {
      name: "MatchWise AI",
      address: fromAddress,
    },
    to: receiverEmail,
    subject,
    text,
    html,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  if (!Array.isArray(result?.accepted) || result.accepted.length === 0) {
    const error = new Error("SMTP did not accept the feedback notification.");
    error.code = "FEEDBACK_EMAIL_NOT_ACCEPTED";
    throw error;
  }

  return result;
}
