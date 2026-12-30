import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { College, User, Asset, CampusRequest, Evidence } from "./models.js";
import { auth, allow, collegeScope } from "./middleware.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(",") || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));
const port = process.env.PORT || 5000;

const safeUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role,
  collegeId: u.collegeId, collegeCode: u.collegeCode, department: u.department
});

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "CampusDrishti API" }));

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
  const user = await User.findOne({ email: String(email).toLowerCase(), active: true }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  const token = jwt.sign({
    sub: String(user._id), role: user.role, collegeId: user.collegeId ? String(user.collegeId) : null,
    collegeCode: user.collegeCode
  }, process.env.JWT_SECRET, { expiresIn: "8h" });
  res.json({ token, user: safeUser(user) });
});

app.get("/api/auth/me", auth, async (req, res) => {
  const user = await User.findById(req.user.sub);
  if (!user || !user.active) return res.status(401).json({ message: "Account is unavailable." });
  res.json({ user: safeUser(user) });
});

// Super-admin: manage colleges and view platform-wide totals.
app.get("/api/super/overview", auth, allow("superadmin"), async (_req, res) => {
  const [colleges, users, assets, requests] = await Promise.all([
    College.countDocuments(), User.countDocuments(), Asset.countDocuments(), CampusRequest.countDocuments()
  ]);
  res.json({ colleges, users, assets, requests });
});
app.get("/api/super/colleges", auth, allow("superadmin"), async (_req, res) => {
  res.json(await College.find().sort({ createdAt: -1 }));
});
app.post("/api/super/colleges", auth, allow("superadmin"), async (req, res) => {
  const { name, code, city, state } = req.body || {};
  if (!name || !code) return res.status(400).json({ message: "College name and code are required." });
  try {
    const college = await College.create({ name, code, city, state });
    res.status(201).json(college);
  } catch (e) {
    res.status(409).json({ message: e.code === 11000 ? "That college code already exists." : "Could not create college." });
  }
});
app.patch("/api/super/colleges/:id", auth, allow("superadmin"), async (req, res) => {
  const college = await College.findByIdAndUpdate(req.params.id, { $set: { active: !!req.body.active } }, { new: true });
  if (!college) return res.status(404).json({ message: "College not found." });
  res.json(college);
});
app.post("/api/super/colleges/:id/admins", auth, allow("superadmin"), async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 10) return res.status(400).json({ message: "Name, email and a password of at least 10 characters are required." });
  const college = await College.findById(req.params.id);
  if (!college) return res.status(404).json({ message: "College not found." });
  try {
    const user = await User.create({
      name, email, passwordHash: await bcrypt.hash(password, 12),
      role: "admin", collegeId: college._id, collegeCode: college.code
    });
    res.status(201).json({ user: safeUser(user) });
  } catch (e) {
    res.status(409).json({ message: e.code === 11000 ? "Email already exists." : "Could not create administrator." });
  }
});

// College-scoped data.
app.get("/api/dashboard", auth, collegeScope, async (req, res) => {
  const filter = req.user.role === "superadmin" ? {} : { collegeId: req.collegeId };
  const [assets, requests, open, resolved, evidence] = await Promise.all([
    Asset.countDocuments(filter), CampusRequest.countDocuments(filter),
    CampusRequest.countDocuments({ ...filter, status: { $in: ["Submitted", "Under review", "In progress"] } }),
    CampusRequest.countDocuments({ ...filter, status: "Resolved" }), Evidence.countDocuments(filter)
  ]);
  res.json({ assets, requests, open, resolved, evidence });
});

app.get("/api/assets", auth, allow("admin", "maintenance", "superadmin"), collegeScope, async (req, res) => {
  const filter = req.user.role === "superadmin" && req.query.collegeId ? { collegeId: req.query.collegeId } : { collegeId: req.collegeId };
  res.json(await Asset.find(filter).sort({ updatedAt: -1 }).limit(500));
});
app.post("/api/assets", auth, allow("admin"), collegeScope, async (req, res) => {
  const { assetCode, name, category, location, condition, notes, warrantyUntil } = req.body || {};
  if (!assetCode || !name) return res.status(400).json({ message: "Asset code and name are required." });
  try {
    const asset = await Asset.create({ collegeId: req.collegeId, assetCode, name, category, location, condition, notes, warrantyUntil: warrantyUntil || null, createdBy: req.user.sub });
    res.status(201).json(asset);
  } catch (e) {
    res.status(409).json({ message: e.code === 11000 ? "Asset code already exists in this college." : "Could not save asset." });
  }
});
app.patch("/api/assets/:id", auth, allow("admin", "maintenance"), collegeScope, async (req, res) => {
  const allowed = ["name", "category", "location", "condition", "notes", "warrantyUntil"];
  const update = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  const asset = await Asset.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, { $set: update }, { new: true, runValidators: true });
  if (!asset) return res.status(404).json({ message: "Asset not found." });
  res.json(asset);
});

app.get("/api/requests", auth, collegeScope, async (req, res) => {
  const filter = { collegeId: req.collegeId };
  if (req.user.role === "student") filter.submittedBy = req.user.sub;
  const rows = await CampusRequest.find(filter).populate("submittedBy", "name email").populate("assignedTo", "name").sort({ createdAt: -1 }).limit(500);
  res.json(rows);
});
app.post("/api/requests", auth, allow("student", "admin"), collegeScope, async (req, res) => {
  const { title, description, category, location } = req.body || {};
  if (!title || !description) return res.status(400).json({ message: "Title and description are required." });
  const row = await CampusRequest.create({ collegeId: req.collegeId, submittedBy: req.user.sub, title, description, category, location });
  res.status(201).json(row);
});
app.patch("/api/requests/:id", auth, allow("admin", "maintenance"), collegeScope, async (req, res) => {
  const allowed = ["status", "priority", "adminNote", "assignedTo"];
  const update = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  const row = await CampusRequest.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, { $set: update }, { new: true, runValidators: true });
  if (!row) return res.status(404).json({ message: "Request not found." });
  res.json(row);
});
app.post("/api/requests/:id/support", auth, allow("student"), collegeScope, async (req, res) => {
  const row = await CampusRequest.findOne({ _id: req.params.id, collegeId: req.collegeId });
  if (!row) return res.status(404).json({ message: "Request not found." });
  if (String(row.submittedBy) === req.user.sub) return res.status(400).json({ message: "You cannot support your own request." });
  if (row.supporters.some(id => String(id) === req.user.sub)) return res.status(409).json({ message: "You have already supported this request." });
  row.supporters.push(req.user.sub); row.supportCount = row.supporters.length; await row.save();
  res.json({ supportCount: row.supportCount });
});

app.get("/api/evidence", auth, allow("admin", "superadmin"), collegeScope, async (req, res) => {
  res.json(await Evidence.find({ collegeId: req.collegeId }).sort({ updatedAt: -1 }));
});
app.post("/api/evidence", auth, allow("admin"), collegeScope, async (req, res) => {
  const { criterion, title, description, fileName, status } = req.body || {};
  if (!criterion || !title) return res.status(400).json({ message: "Criterion and title are required." });
  const row = await Evidence.create({ collegeId: req.collegeId, criterion, title, description, fileName, status, uploadedBy: req.user.sub });
  res.status(201).json(row);
});
app.patch("/api/evidence/:id", auth, allow("admin"), collegeScope, async (req, res) => {
  const allowed = ["criterion", "title", "description", "fileName", "status"];
  const update = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  const row = await Evidence.findOneAndUpdate({ _id: req.params.id, collegeId: req.collegeId }, { $set: update }, { new: true, runValidators: true });
  if (!row) return res.status(404).json({ message: "Evidence record not found." });
  res.json(row);
});

// Basic transparent priority suggestion; this is a rule-based placeholder, not an AI model.
app.get("/api/priority-suggestions", auth, allow("admin"), collegeScope, async (req, res) => {
  const rows = await CampusRequest.find({ collegeId: req.collegeId, status: { $nin: ["Resolved", "Rejected"] } }).sort({ supportCount: -1, createdAt: 1 }).limit(100);
  const suggestions = rows.map(r => {
    const urgentWords = /unsafe|electric|fire|leak|injury|exposed wire|emergency/i.test(`${r.title} ${r.description}`);
    const priority = urgentWords ? "Critical" : r.supportCount >= 10 ? "High" : r.supportCount >= 4 ? "Medium" : "Low";
    return { id: r._id, title: r.title, category: r.category, supportCount: r.supportCount, suggestedPriority: priority,
      reason: urgentWords ? "Contains a safety-related term; verify promptly." : `${r.supportCount} student support(s); staff should review the impact.` };
  });
  res.json({ note: "Rule-based demonstration only. An administrator must verify every suggestion.", suggestions });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Unexpected server error." });
});

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy server/.env.example to server/.env and set a strong secret.");
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/campusdrishti");
console.log("MongoDB connected");
app.listen(port, () => console.log(`CampusDrishti API running on ${port}`));
