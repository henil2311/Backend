const express = require("express");
const Ticket = require("../models/Ticket");
const TicketStatusLog = require("../models/TicketStatusLog");
const User = require("../models/User");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const isValidTransition = require("../utils/statusTransition");

const router = express.Router();

router.post("/", auth, async (req, res) => {
  try {
    const { title, description, priority } = req.body;

    const ticket = new Ticket({
      title,
      description,
      priority,
      createdBy: req.user.id
    });

    await ticket.save();
    res.status(201).json(ticket);

  } catch (error) {
    res.status(400).json({ message: "Ticket creation failed" });
  }
});

router.get("/", auth, async (req, res) => {
  let tickets;

  if (req.user.role === "MANAGER") {
    tickets = await Ticket.find().populate("createdBy assignedTo");
  } else if (req.user.role === "SUPPORT") {
    tickets = await Ticket.find({ assignedTo: req.user.id });
  } else {
    tickets = await Ticket.find({ createdBy: req.user.id });
  }

  res.json(tickets);
});

router.patch("/:id/assign", auth, role("MANAGER"), async (req, res) => {
  const { userId } = req.body;

  const supportUser = await User.findById(userId);
  if (!supportUser || supportUser.role === "USER") {
    return res.status(400).json({ message: "Cannot assign to this user" });
  }

  const ticket = await Ticket.findById(req.params.id);
  ticket.assignedTo = userId;
  await ticket.save();

  res.json(ticket);
});

router.patch("/:id/status", auth, async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) return res.status(404).json({ message: "Ticket not found" });

  if (!isValidTransition(ticket.status, req.body.status)) {
    return res.status(400).json({ message: "Invalid status transition" });
  }

  await TicketStatusLog.create({
    ticketId: ticket._id,
    oldStatus: ticket.status,
    newStatus: req.body.status,
    changedBy: req.user.id
  });

  ticket.status = req.body.status;
  await ticket.save();

  res.json(ticket);
});

module.exports = router;