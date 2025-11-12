import mongoose from "mongoose";

const memberSchema = new mongoose.Schema({
  member_code: { type: String, unique: true },
  name: String,
  email: { type: String, unique: true },
  mobile: String,
  password: String,

  sponsor_code: String,
  position: { type: String, enum: ["Left", "Right"] },

  left_member: { type: String, default: null },
  right_member: { type: String, default: null },

  left_count: { type: Number, default: 0 },
  right_count: { type: Number, default: 0 },
});

export default mongoose.model("Member", memberSchema);
