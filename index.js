require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const session = require("express-session");
const { initDB } = require("./db");

const filesRoute = require("./routes/files");
const jsonRoute = require("./routes/json");
const feedbackRoute = require("./routes/feedback");
const dashboardRoute = require("./routes/dashboard");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 1000 * 60 * 60 * 8 } // 8 hours
}));

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "Open API is running. Send files, JSON, or feedback to the endpoints below.",
    endpoints: {
      uploadFile:    "POST /files/upload  (multipart, field: 'files')",
      receiveJSON:   "POST /json          (application/json)",
      submitFeedback:"POST /feedback      (application/json)",
      dashboard:     "GET  /dashboard     (password protected)"
    }
  });
});

app.use("/files", filesRoute);
app.use("/json", jsonRoute);
app.use("/feedback", feedbackRoute);
app.use("/dashboard", dashboardRoute);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 Open API running at http://localhost:${PORT}`);
    console.log(`📊 Dashboard: http://localhost:${PORT}/dashboard\n`);
  });
}).catch(err => {
  console.error("❌ DB init failed:", err.message);
  process.exit(1);
});
