import Member from "../models/Member.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Helper to generate unique member code
const generateMemberCode = async () => {
  const count = await Member.countDocuments();
  return "MBR" + (count + 1).toString().padStart(5, "0");
};

// Recursive function to find spill position
const findSpillPosition = async (sponsor, position) => {
  const childKey = position.toLowerCase() + "_member";
  const childCode = sponsor[childKey];
  if (!childCode) return sponsor;

  const child = await Member.findOne({ member_code: childCode });
  return await findSpillPosition(child, position);
};

// Recursive function to update counts upwards
const updateCountsUpward = async (sponsorCode, position) => {
  if (!sponsorCode) return;
  const sponsor = await Member.findOne({ member_code: sponsorCode });
  if (!sponsor) return;

  if (position === "Left") sponsor.left_count += 1;
  else sponsor.right_count += 1;

  await sponsor.save();
  await updateCountsUpward(sponsor.sponsor_code, position);
};

// Member Registration (Join)
export const registerMember = async (req, res) => {
  try {
    const { name, email, mobile, password, sponsor_code, position } = req.body;

    const sponsor = await Member.findOne({ member_code: sponsor_code });
    if (!sponsor) return res.status(400).json({ message: "Invalid Sponsor Code." });

    // Spill Logic
    let finalSponsor = sponsor;
    const posKey = position.toLowerCase() + "_member";
    if (sponsor[posKey]) finalSponsor = await findSpillPosition(sponsor, position);

    const member_code = await generateMemberCode();
    const hashedPassword = await bcrypt.hash(password, 10);

    const newMember = new Member({
      member_code,
      name,
      email,
      mobile,
      password: hashedPassword,
      sponsor_code: finalSponsor.member_code,
      position
    });

    await newMember.save();

    // Update sponsor’s child reference
    if (position === "Left") finalSponsor.left_member = member_code;
    else finalSponsor.right_member = member_code;
    await finalSponsor.save();

    // Update counts recursively
    await updateCountsUpward(finalSponsor.sponsor_code, position);

    res.status(201).json({ message: "Member joined successfully!", member_code });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

// Login
export const loginMember = async (req, res) => {
  try {
    const { email, password } = req.body;
    const member = await Member.findOne({ email });
    if (!member) return res.status(400).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, member.password);
    if (!match) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ member_code: member.member_code }, process.env.JWT_SECRET, { expiresIn: "1d" });
    res.json({ token, member_code: member.member_code });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Profile
export const getProfile = async (req, res) => {
  try {
    const member = await Member.findOne({ member_code: req.params.code }).select("-password");
    if (!member) return res.status(404).json({ message: "Member not found" });
    res.json(member);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Downline View
export const getDownline = async (req, res) => {
  try {
    const { code } = req.params;
    const member = await Member.findOne({ member_code: code });
    if (!member) return res.status(404).json({ message: "Member not found" });

    const left = member.left_member ? await Member.findOne({ member_code: member.left_member }) : null;
    const right = member.right_member ? await Member.findOne({ member_code: member.right_member }) : null;

    res.json({
      left: left ? left.member_code : null,
      right: right ? right.member_code : null,
      left_count: member.left_count,
      right_count: member.right_count
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
