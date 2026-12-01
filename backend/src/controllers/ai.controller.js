import { PDFParse } from "pdf-parse";
import { readFile } from "fs/promises";
import {
  generateInterviewReport,
  generateATSResume,
} from "../services/ai.service.js";
import { saveAnalysisHistory } from "../services/history.service.js";
import logActivity from "../services/activity.service.js";

// ─── Shared PDF parsing helper ─────────────────────────────────────────────
// Handles both memory-based (multer memoryStorage) and disk-based uploads.
// Falls back to raw UTF-8 if PDF parsing fails.
const parseUploadedResume = async (req) => {
  if (!req.file) {
    return req.body.resume;
  }

  let fileBuffer = req.file.buffer;

  if (!fileBuffer && req.file.path) {
    try {
      fileBuffer = await readFile(req.file.path);
    } catch (err) {
      console.warn(
        "[AI Controller] Failed to read uploaded file from disk:",
        err.message,
      );
      return undefined;
    }
  }

  if (fileBuffer) {
    const header = fileBuffer.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      const err = new Error("Uploaded file is not a valid PDF document.");
      err.statusCode = 400;
      err.code = "INVALID_PDF_CONTENT";
      throw err;
    }
    try {
      const uint8Data = new Uint8Array(fileBuffer);
      const parser = new PDFParse(uint8Data);
      const { text } = await parser.getText();
      return text?.trim();
    } catch (err) {
      console.warn(
        "[AI Controller] PDF parsing failed:",
        err.message,
      );
      return undefined;
    }
  }

  return undefined;
};

// ─── Analyze flow (Interview Report) ───────────────────────────────────────
// Mandatory: resume (uploaded file OR text body field), jobDescription, selfDescription.
// Also used by the frontend as a background call right after resume generation,
// passing the generated resume as plain text in the "resume" body field (no file).
export async function generateInterviewReportController(req, res) {
  try {
    const resume = (await parseUploadedResume(req)) || undefined;
    const jobDescription = req.body.jobDescription;
    const selfDescription =
      req.body.selfDescription ?? req.body.selfDeclaration;

    if (!resume || !jobDescription || !selfDescription) {
      return res.status(400).json({
        success: false,
        message:
          "Resume file, job description, and self description are required.",
      });
    }

    const report = await generateInterviewReport({
      resume,
      jobDescription,
      selfDescription,
    });

    const savedHistory = await saveAnalysisHistory({
      userId: req.user.id,
      type: "interview_report",
      resumeName: req.file?.originalname || "Resume",
      jobTitle: req.body.jobTitle,
      company: req.body.company,
      matchScore: report?.matchScore,
      skills: Array.isArray(report?.skillsGaps)
        ? report.skillsGaps.map((s) => s.skill).filter(Boolean)
        : [],
      reportData: report,
    });

    logActivity({
      userId: req.user.id,
      eventType: "INTERVIEW_REPORT_GENERATED",
      description: `Generated interview preparation report${req.body.jobTitle ? ` for "${req.body.jobTitle}"` : ""}`,
      metadata: {
        jobTitle: req.body.jobTitle || "Untitled Role",
        company: req.body.company || "",
        matchScore: report?.matchScore || 0,
      },
      req,
    });

    res.status(200).json({
      success: true,
      report,
      historySaved: Boolean(savedHistory),
    });
  } catch (error) {
    if (error?.statusCode === 400) {
      return res.status(400).json({
        success: false,
        message: error.message,
        code: error.code || "BAD_REQUEST",
      });
    }
    console.error(
      "[AI Controller] Interview report error:",
      error?.message || error,
    );
    res.status(503).json({
      success: false,
      message: "AI service is currently unavailable. Please try again later.",
      error:
        process.env.NODE_ENV === "development"
          ? error?.message || error
          : undefined,
    });
  }
}

// ─── Generate Resume flow ──────────────────────────────────────────────────
// Mandatory: jobDescription, selfDescription. Resume upload is OPTIONAL.
// Responds as soon as the resume is generated — does NOT wait on analysis.
// The frontend triggers analysis separately, in the background, right after this resolves.
export async function generateATSResumeController(req, res) {
  try {
    const resume = (await parseUploadedResume(req)) || undefined;
    const jobDescription = req.body.jobDescription;
    const selfDescription =
      req.body.selfDescription ?? req.body.selfDeclaration;

    if (!jobDescription || !selfDescription) {
      return res.status(400).json({
        success: false,
        message: "Job description and self description are required.",
      });
    }

    const optimizedResume = await generateATSResume({
      resume, // optional — may be undefined
      jobDescription,
      selfDescription,
    });

    const savedHistory = await saveAnalysisHistory({
      userId: req.user.id,
      type: "ats_resume",
      resumeName: req.file?.originalname || "Generated Resume",
      jobTitle: req.body.jobTitle,
      company: req.body.company,
      matchScore: optimizedResume?.atsReport?.score,
      skills: Array.isArray(optimizedResume?.resume?.skills?.technical)
        ? optimizedResume.resume.skills.technical
        : [],
      reportData: optimizedResume,
    });

    logActivity({
      userId: req.user.id,
      eventType: "RESUME_ANALYZED",
      description: `Generated ATS optimized resume${req.body.jobTitle ? ` for "${req.body.jobTitle}"` : ""}`,
      metadata: {
        jobTitle: req.body.jobTitle || "Untitled Role",
        company: req.body.company || "",
        score: optimizedResume?.atsReport?.score || 0,
      },
      req,
    });

    res.status(200).json({
      success: true,
      optimizedResume,
      historySaved: Boolean(savedHistory),
    });
  } catch (error) {
    if (error?.statusCode === 400) {
      return res.status(400).json({
        success: false,
        message: error.message,
        code: error.code || "BAD_REQUEST",
      });
    }
    console.error("[AI Controller] ATS resume error:", error?.message || error);
    res.status(503).json({
      success: false,
      message:
        "AI resume generation is currently unavailable. Please try again later.",
      error:
        process.env.NODE_ENV === "development"
          ? error?.message || error
          : undefined,
    });
  }
}
