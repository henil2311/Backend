const express = require("express");
const TicketComment = require("../models/TicketComment");
const Ticket = require("../models/Ticket");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/:ticketId", auth, async (req, res) => {
  const ticket = await Ticket.findById(req.params.ticketId);
  if (!ticket) return res.status(404).json({ message: "Ticket not found" });

  const comment = new TicketComment({
    ticketId: ticket._id,
    userId: req.user.id,
    comment: req.body.comment
  });

  await comment.save();
  res.status(201).json(comment);
});

router.get("/:ticketId", auth, async (req, res) => {
  const comments = await TicketComment.find({
    ticketId: req.params.ticketId
  }).populate("userId");

  res.json(comments);
});

module.exports = router;