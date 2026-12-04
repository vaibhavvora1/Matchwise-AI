import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#fffaf3] text-[#1f2937]">
      {/* React 19 hoists these into <head>. Keeps the 404 out of Google's index. */}
      <title>Page not found | MatchWise AI</title>
      <meta name="robots" content="noindex, nofollow" />

      {/* soft background shapes */}
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-200/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-orange-100 blur-3xl" />

      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-2 md:px-10">
        {/* left: message */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="text-left"
        >
          <span className="inline-flex items-center rounded-full border border-amber-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-600 shadow-sm">
            Error 404
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            This page didn&apos;t make
            <br />
            <span className="text-amber-500">the shortlist.</span>
          </h1>

          <p className="mt-4 max-w-md text-base leading-relaxed text-gray-600">
            The link may be broken, or the page may have moved. Let&apos;s get
            you back to building a stronger resume and preparing for your next
            interview.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-amber-500/30 transition hover:-translate-y-0.5 hover:bg-amber-600"
            >
              Back to home
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-800 transition hover:-translate-y-0.5 hover:border-amber-400 hover:text-amber-600"
            >
              Go back
            </button>
          </div>

          <p className="mt-8 text-sm text-gray-500">
            Looking for something else?{" "}
            <Link
              to="/login"
              className="font-medium text-amber-600 underline-offset-4 hover:underline"
            >
              Log in
            </Link>{" "}
            or{" "}
            <Link
              to="/register"
              className="font-medium text-amber-600 underline-offset-4 hover:underline"
            >
              create an account
            </Link>
            .
          </p>
        </motion.section>

        {/* right: resume card with a missing page */}
        <motion.aside
          initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          className="hidden md:block"
          aria-hidden="true"
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="mx-auto w-full max-w-sm rounded-3xl border border-amber-100 bg-white p-7 shadow-xl shadow-amber-900/5"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-2/3 rounded bg-gray-200" />
                <div className="h-2.5 w-1/3 rounded bg-gray-100" />
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="h-2.5 w-full rounded bg-gray-100" />
              <div className="h-2.5 w-11/12 rounded bg-gray-100" />
              <div className="h-2.5 w-4/5 rounded bg-gray-100" />
            </div>

            {/* the "missing" section */}
            <div className="mt-6 flex items-center justify-between rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50 px-5 py-6">
              <span className="text-5xl font-black text-amber-500">404</span>
              <span className="max-w-[7rem] text-right text-xs font-medium leading-snug text-amber-700">
                Section not found on this resume
              </span>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="h-2.5 w-full rounded bg-gray-100" />
              <div className="h-2.5 w-3/4 rounded bg-gray-100" />
            </div>
          </motion.div>
        </motion.aside>
      </div>
    </main>
  );
}