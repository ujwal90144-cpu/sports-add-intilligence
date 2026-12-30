const express = require("express");
const agentController = require("../controllers/agentController");
const { requireAuth, optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/query", optionalAuth, agentController.queryAgent);
router.get("/history", requireAuth, agentController.getAgentHistory);

module.exports = router;
