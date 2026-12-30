const express = require("express");
const matchController = require("../controllers/matchController");
const { requireAuth, optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", optionalAuth, matchController.getMatches);
router.get("/:id", optionalAuth, matchController.getMatchById);
router.post("/", requireAuth, matchController.createMatch);
router.post("/:id/refresh-odds", requireAuth, matchController.refreshMatchOdds);

module.exports = router;
