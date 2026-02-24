const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", auth, role("MANAGER"), async (req, res) => {
  try {
    const { name, email, password, role: userRole } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: userRole
    });

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json(userResponse);

  } catch (error) {
    res.status(400).json({ message: "Error creating user" });
  }
});

router.get("/", auth, role("MANAGER"), async (req, res) => {
  const users = await User.find().select("-password");
  res.json(users);
});

router.get("/:id", auth, async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (req.user.role !== "MANAGER" && req.user.id !== req.params.id) {
    return res.status(403).json({ message: "Access denied" });
  }

  res.json(user);
});

router.put("/:id", auth, async (req, res) => {
  const { name, email, password, role: newRole } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (req.user.role !== "MANAGER" && req.user.id !== req.params.id) {
    return res.status(403).json({ message: "Access denied" });
  }

  if (name) user.name = name;
  if (email) user.email = email;

  if (newRole && req.user.role === "MANAGER") {
    user.role = newRole;
  }

  if (password) {
    user.password = await bcrypt.hash(password, 10);
  }

  await user.save();

  const updatedUser = user.toObject();
  delete updatedUser.password;

  res.json(updatedUser);
});

router.delete("/:id", auth, role("MANAGER"), async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  await user.deleteOne();

  res.status(200).json({ message: "User deleted successfully" });
});

module.exports = router;