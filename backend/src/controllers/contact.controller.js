import crypto from "crypto";
import ContactMessage from "../models/contactMessage.model.js";
import logActivity from "../services/activity.service.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeText = (value) =>
  String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();

export async function createContactController(req, res) {
  try {
    const name = normalizeText(req.body?.name);
    const email = normalizeText(req.body?.email).toLowerCase();
    const subject = normalizeText(req.body?.subject || "General Question");
    const message = normalizeText(req.body?.message);

    const errors = [];
    if (name.length < 2 || name.length > 100) {
      errors.push({ field: "name", message: "Name must be between 2 and 100 characters." });
    }
    if (!EMAIL_REGEX.test(email)) {
      errors.push({ field: "email", message: "Please enter a valid email address." });
    }
    if (subject.length < 2 || subject.length > 150) {
      errors.push({ field: "subject", message: "Subject must be between 2 and 150 characters." });
    }
    if (message.length < 10 || message.length > 3000) {
      errors.push({ field: "message", message: "Message must be between 10 and 3000 characters." });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Please fix the highlighted contact fields.",
        code: "VALIDATION_ERROR",
        errors,
      });
    }

    const messageHash = crypto
      .createHash("sha256")
      .update(`${email}:${subject.toLowerCase()}:${message.toLowerCase()}`)
      .digest("hex");

    const duplicate = await ContactMessage.findOne({
      email,
      messageHash,
      createdAt: { $gte: new Date(Date.now() - 2 * 60 * 1000) },
    })
      .select("_id")
      .lean();

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This support message was already received. Thank you.",
        code: "DUPLICATE_CONTACT",
      });
    }

    const saved = await ContactMessage.create({
      userId: req.user?.id || null,
      name,
      email,
      subject,
      message,
      messageHash,
      status: "new",
    });

    if (req.user?.id) {
      logActivity({
        userId: req.user.id,
        eventType: "CONTACT_SUBMITTED",
        description: `Submitted support inquiry: "${subject.slice(0, 80)}"`,
        metadata: { contactId: saved._id, subject },
        req,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Support message sent successfully! We will get back to you shortly.",
      contact: {
        id: saved._id,
        subject: saved.subject,
        createdAt: saved.createdAt,
      },
    });
  } catch (error) {
    console.error("[Contact Controller] Submit error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to submit your message right now. Please try again later.",
      code: "CONTACT_SUBMIT_FAILED",
    });
  }
}
