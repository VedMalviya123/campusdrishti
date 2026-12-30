import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { College, User, Asset, CampusRequest, Evidence } from "./models.js";

if (!process.env.JWT_SECRET) console.warn("Set JWT_SECRET in server/.env before running the API.");
await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/campusdrishti");

let college = await College.findOne({ code: "HBTU" });
if (!college) college = await College.create({ name: "Harcourt Butler Technical University", code: "HBTU", city: "Kanpur", state: "Uttar Pradesh" });

const demoUsers = [
  { name: "Platform Super Admin", email: "superadmin@campusdrishti.demo", password: "ChangeMe!12345", role: "superadmin", collegeId: null, collegeCode: null },
  { name: "HBTU Administrator", email: "admin@hbtu.demo", password: "ChangeMe!12345", role: "admin", collegeId: college._id, collegeCode: "HBTU" },
  { name: "Maintenance Team", email: "maintenance@hbtu.demo", password: "ChangeMe!12345", role: "maintenance", collegeId: college._id, collegeCode: "HBTU" },
  { name: "Demo Student", email: "student@hbtu.demo", password: "ChangeMe!12345", role: "student", collegeId: college._id, collegeCode: "HBTU", department: "Mechanical Engineering" }
];
const created = {};
for (const item of demoUsers) {
  let user = await User.findOne({ email: item.email });
  if (!user) user = await User.create({ ...item, passwordHash: await bcrypt.hash(item.password, 12) });
  created[item.role] = user;
}
if (await Asset.countDocuments({ collegeId: college._id }) === 0) {
  await Asset.insertMany([
    { collegeId: college._id, assetCode: "HBTU-LAB-001", name: "Mechanical Workshop Lathe", category: "Equipment", location: "Mechanical Workshop", condition: "Needs attention" },
    { collegeId: college._id, assetCode: "HBTU-CLS-014", name: "Lecture Hall Projector", category: "Classroom", location: "Block A · Room 14", condition: "Good" },
    { collegeId: college._id, assetCode: "HBTU-LAB-022", name: "Materials Testing Machine", category: "Laboratory", location: "Materials Lab", condition: "Out of service" }
  ]);
}
if (await CampusRequest.countDocuments({ collegeId: college._id }) === 0) {
  await CampusRequest.insertMany([
    { collegeId: college._id, submittedBy: created.student._id, title: "Projector display needs inspection", description: "The display in the lecture hall is intermittent.", category: "IT", location: "Block A · Room 14", supportCount: 6 },
    { collegeId: college._id, submittedBy: created.student._id, title: "Workshop equipment maintenance", description: "Please schedule an inspection of workshop equipment.", category: "Laboratory", location: "Mechanical Workshop", priority: "High", supportCount: 3 }
  ]);
}
if (await Evidence.countDocuments({ collegeId: college._id }) === 0) {
  await Evidence.insertMany([
    { collegeId: college._id, criterion: "Infrastructure", title: "Laboratory equipment inventory", status: "Available" },
    { collegeId: college._id, criterion: "Student Support", title: "Student grievance summary", status: "Needs update" },
    { collegeId: college._id, criterion: "Maintenance", title: "Annual maintenance records", status: "Missing" }
  ]);
}
console.log("Seed complete. Demo accounts (change passwords before any real deployment):");
for (const u of demoUsers) console.log(`${u.role}: ${u.email} / ${u.password}`);
await mongoose.disconnect();
