import mongoose from "mongoose";

const { Schema, model } = mongoose;

const collegeSchema = new Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  city: { type: String, default: "Kanpur" },
  state: { type: String, default: "Uttar Pradesh" },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  collegeId: { type: Schema.Types.ObjectId, ref: "College", default: null },
  collegeCode: { type: String, default: null },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["superadmin", "admin", "maintenance", "student"], required: true },
  department: { type: String, default: "" },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const assetSchema = new Schema({
  collegeId: { type: Schema.Types.ObjectId, ref: "College", required: true, index: true },
  assetCode: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, enum: ["Laboratory", "Classroom", "Equipment", "Library", "Other"], default: "Equipment" },
  location: { type: String, default: "" },
  condition: { type: String, enum: ["Good", "Needs attention", "Out of service"], default: "Good" },
  notes: { type: String, default: "" },
  warrantyUntil: { type: Date, default: null },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

assetSchema.index({ collegeId: 1, assetCode: 1 }, { unique: true });

const requestSchema = new Schema({
  collegeId: { type: Schema.Types.ObjectId, ref: "College", required: true, index: true },
  submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  category: { type: String, enum: ["Infrastructure", "Laboratory", "Cleanliness", "IT", "Safety", "Other"], default: "Other" },
  location: { type: String, default: "" },
  status: { type: String, enum: ["Submitted", "Under review", "In progress", "Resolved", "Rejected"], default: "Submitted" },
  priority: { type: String, enum: ["Low", "Medium", "High", "Critical"], default: "Medium" },
  supportCount: { type: Number, default: 0 },
  supporters: [{ type: Schema.Types.ObjectId, ref: "User" }],
  adminNote: { type: String, default: "" },
  assignedTo: { type: Schema.Types.ObjectId, ref: "User", default: null }
}, { timestamps: true });

const evidenceSchema = new Schema({
  collegeId: { type: Schema.Types.ObjectId, ref: "College", required: true, index: true },
  criterion: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  fileName: { type: String, default: "" },
  status: { type: String, enum: ["Available", "Needs update", "Missing"], default: "Available" },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

export const College = model("College", collegeSchema);
export const User = model("User", userSchema);
export const Asset = model("Asset", assetSchema);
export const CampusRequest = model("CampusRequest", requestSchema);
export const Evidence = model("Evidence", evidenceSchema);
