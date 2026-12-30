const aiAgentService = require("../services/aiAgentService");
const agentLogModel = require("../models/agentLogModel");

async function queryAgent(req, res, next) {
  try {
    const { query } = req.body || {};
    const result = await aiAgentService.runAgentQuery({
      query,
      userId: req.user?.id || null,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

async function getAgentHistory(req, res, next) {
  try {
    const history = await agentLogModel.getRecentQueriesByUser(req.user.id);
    return res.status(200).json({ history });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  queryAgent,
  getAgentHistory,
};
