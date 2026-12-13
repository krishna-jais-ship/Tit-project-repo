require("dotenv").config();

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const twilio = require("twilio");

const app = express();
const sessions = new Map();
const profileDirectory = process.env.TITVAULT_DATA_DIR || path.join(os.homedir(), ".tit-vault");
const profileFile = path.join(profileDirectory, "profiles.json");

function loadProfiles() {
  try {
    const storedProfiles = JSON.parse(fs.readFileSync(profileFile, "utf8"));
    if (!storedProfiles || Array.isArray(storedProfiles) || typeof storedProfiles !== "object") {
      throw new Error("Stored profile data has an invalid format.");
    }
    return storedProfiles;
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

const profiles = loadProfiles();

function saveProfiles() {
  fs.mkdirSync(profileDirectory, { recursive: true });
  const temporaryFile = `${profileFile}.${process.pid}.tmp`;
  fs.writeFileSync(temporaryFile, JSON.stringify(profiles), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(temporaryFile, profileFile);
}

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
const twilioClient = accountSid && authToken ? twilio(accountSid, authToken) : null;
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production"
};
const sendCodeLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many codes requested. Please try again later." }
});
const verifyCodeLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many attempts. Please request a new code later." }
});
const guestLoginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please try again later." }
});
const profileLookupLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many profile lookups. Please try again later." }
});

function getSession(sessionId) {
  const session = sessions.get(sessionId);
  if (session && Date.now() - session.createdAt <= 7 * 24 * 60 * 60 * 1000) {
    return session;
  }
  sessions.delete(sessionId);
  return null;
}

function normalizePhone(value) {
  const phone = String(value || "").trim();
  return phone.startsWith("+") ? phone : `+91${phone.replace(/\D/g, "")}`;
}

function requireConfigured(req, res, next) {
  if (!twilioClient || !verifyServiceSid) {
    return res.status(503).json({
      error: "Twilio configuration missing. Create .env using .env.example."
    });
  }
  next();
}

app.post("/api/auth/send-code", sendCodeLimit, requireConfigured, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = normalizePhone(req.body.phone);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Valid email is required." });
    }
    if (!/^\+91[6-9][0-9]{9}$/.test(phone)) {
      return res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
    }

    await twilioClient.verify.v2
      .services(verifyServiceSid)
      .verifications.create({ to: phone, channel: "whatsapp" });

    res.cookie("pendingLogin", `${phone}|${email}`, {
      ...cookieOptions,
      maxAge: 10 * 60 * 1000
    });
    res.json({ message: "Verification code sent on WhatsApp." });
  } catch (error) {
    console.error("Twilio send-code error:", error.message);
    res.status(502).json({ error: "Could not send WhatsApp verification code." });
  }
});

app.post("/api/auth/guest-login", guestLoginLimit, (req, res) => {
  let name = String(req.body.name || "").trim().replace(/\s+/g, " ");
  const phone = normalizePhone(req.body.phone);

  if (!/^\+91[6-9][0-9]{9}$/.test(phone)) {
    return res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
  }

  const savedProfile = profiles[phone];
  if (savedProfile) {
    name = savedProfile.name;
  } else {
    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ error: "Enter a name between 2 and 60 characters." });
    }
    profiles[phone] = { name, createdAt: new Date().toISOString() };
    try {
      saveProfiles();
    } catch (error) {
      delete profiles[phone];
      console.error("Profile save error:", error.message);
      return res.status(500).json({ error: "Could not save your profile. Please try again." });
    }
  }

  const sessionId = crypto.randomBytes(32).toString("hex");
  sessions.set(sessionId, { name, phone, verified: false, createdAt: Date.now() });
  res.cookie("titVaultSession", sessionId, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  res.json({ message: "Login successful.", user: { name, phone, verified: false } });
});

app.get("/api/auth/profile", profileLookupLimit, (req, res) => {
  const phone = normalizePhone(req.query.phone);
  if (!/^\+91[6-9][0-9]{9}$/.test(phone)) {
    return res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
  }

  const profile = profiles[phone];
  res.json(profile ? { exists: true, name: profile.name } : { exists: false });
});

app.post("/api/auth/verify-code", requireConfigured, verifyCodeLimit, async (req, res) => {
  try {
    const code = String(req.body.code || "").trim();
    const pending = req.cookies.pendingLogin;

    if (!/^\d{4,8}$/.test(code) || !pending) {
      return res.status(400).json({ error: "Code or login details are missing." });
    }

    const [phone, email] = pending.split("|");
    const verification = await twilioClient.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({ to: phone, code });

    if (verification.status !== "approved") {
      return res.status(401).json({ error: "Invalid or expired verification code." });
    }

    const sessionId = crypto.randomBytes(32).toString("hex");
    sessions.set(sessionId, { phone, email, verified: true, createdAt: Date.now() });

    res.cookie("titVaultSession", sessionId, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.clearCookie("pendingLogin");
    res.json({ message: "Login successful.", user: { email, phone } });
  } catch (error) {
    console.error("Twilio verify-code error:", error.message);
    res.status(502).json({ error: "Could not verify WhatsApp code." });
  }
});

app.get("/api/auth/me", (req, res) => {
  const session = getSession(req.cookies.titVaultSession);
  if (!session) return res.status(401).json({ authenticated: false });
  res.json({
    authenticated: true,
    user: {
      name: session.name || session.email,
      email: session.email,
      phone: session.phone,
      verified: session.verified
    }
  });
});

app.post("/api/auth/logout", (req, res) => {
  sessions.delete(req.cookies.titVaultSession);
  res.clearCookie("titVaultSession", cookieOptions);
  res.json({ message: "Logged out." });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use(express.static(path.join(__dirname,"public")));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`TIT Vault running at http://localhost:${port}`);
});
