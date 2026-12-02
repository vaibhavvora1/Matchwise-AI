import dns from "dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]); // Google + Cloudflare DNS
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env only in local development. In production (Render), environment
// variables come from the dashboard, so there is no .env file in the image.
if (process.env.NODE_ENV !== "production") {
  // Explicit path — no longer depends on the current working directory
  // you happen to launch the process from.
  const dotenvResult = dotenv.config({
    path: path.join(__dirname, ".env"),
    quiet: true,
  });

  if (dotenvResult.error) {
    console.error(
      "[dotenv] Failed to load .env file:",
      dotenvResult.error.message,
    );
  } else {
    console.log(
      "[dotenv] .env loaded. RAPID_API_KEY present:",
      !!process.env.RAPID_API_KEY,
    );
  }
}

/**
 * Boots the server by initializing connections to the MongoDB database
 * then starts the Express app.
 */
const startServer = async () => {
  try {
    // Load app configuration only after dotenv has populated process.env.
    // Static ESM imports would evaluate app.js before dotenv.config() runs.
    const [{ default: app }, { default: connectDB }] = await Promise.all([
      import("./src/app.js"),
      import("./src/config/db.js"),
    ]);

    // Connect to database once at startup
    await connectDB();

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error(
      "[Server Startup Error]: Fatal failure during startup sequence:",
      error.message,
    );
    process.exit(1);
  }
};

// Removed automatic AI generation at startup because it can fail due to
// quota/external API limits and should not prevent the app from running.
startServer();
