const express = require("express");
const favoriteController = require("../controllers/favoriteController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(requireAuth);
router.get("/", favoriteController.getFavorites);
router.post("/", favoriteController.addFavorite);
router.delete("/:matchId", favoriteController.removeFavorite);

module.exports = router;
