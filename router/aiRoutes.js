const express = require("express");
const router = express.Router();
const { protect, requireAdmin, requireAdminOrEditor } = require("../midelware/authMiddleware");
const aiController = require("../controlleur/aiController");
const geminiAiController = require("../controlleur/geminiAiController");
const AiSetting = require("../model/AiSetting");

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const getLevelSettings = async () => {
  let setting = await AiSetting.findOne({ key: "global" }).lean();
  if (!setting) {
    const enabledLevels = Object.fromEntries(LEVELS.map(level => [level, true]));
    await AiSetting.create({ key: "global", enabledLevels });
    setting = await AiSetting.findOne({ key: "global" }).lean();
  } else if (!setting.enabledLevels) {
    const enabledLevels = Object.fromEntries(
      LEVELS.map(level => [level, setting.enabled !== false])
    );
    await AiSetting.updateOne(
      { _id: setting._id, enabledLevels: { $exists: false } },
      { $set: { enabledLevels }, $unset: { enabled: "" } }
    );
    setting = await AiSetting.findOne({ key: "global" }).lean();
  }
  return setting.enabledLevels;
};

router.use(protect);
router.get("/settings", async (req, res, next) => {
  try {
    const enabledLevels = await getLevelSettings();
    return res.status(200).json({ enabledLevels });
  } catch (error) {
    next(error);
  }
});
router.patch("/settings", requireAdminOrEditor, async (req, res, next) => {
  try {
    const { level, enabled } = req.body;
    if (!LEVELS.includes(level) || typeof enabled !== "boolean") {
      return res.status(400).json({ message: "Le niveau ou la valeur d’activation est invalide." });
    }
    await getLevelSettings();
    await AiSetting.updateOne(
      { key: "global" },
      { $set: { [`enabledLevels.${level}`]: enabled } }
    );
    const enabledLevels = await getLevelSettings();
    return res.status(200).json({ enabledLevels });
  } catch (error) {
    next(error);
  }
});
router.use(async (req, res, next) => {
  if (req.user.role !== "student") return next();
  try {
    const enabledLevels = await getLevelSettings();
    if (enabledLevels[req.user.italianLevel] === false) {
      return res.status(403).json({
        message: `Les fonctions IA sont désactivées pour le niveau ${req.user.italianLevel}.`,
      });
    }
    next();
  } catch (error) {
    next(error);
  }
});
router.post("/correct-sentence", geminiAiController.correctSentence);
router.post("/explain-phrase", geminiAiController.explainPhrase);
router.post("/correct-paragraph", geminiAiController.correctParagraph);
router.post("/translate-explain", geminiAiController.translateAndExplain);
router.post("/conversation", geminiAiController.chatInScenario);
router.post("/generate-app", aiController.generateApp);
router.post("/generate-reading-story", requireAdmin, aiController.generateReadingStory);
router.get("/review-questions", geminiAiController.generateErrorRevisionQuestions);
router.post("/review-questions", geminiAiController.generateErrorRevisionQuestions);

module.exports = router;
