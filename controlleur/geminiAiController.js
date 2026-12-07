const DynamicContent = require("../model/DynamicContent");
const geminiService = require("../services/geminiService");

const readText = (body, key, label, maxLength = 4000) => {
  const value = body?.[key];
  if (typeof value !== "string" || !value.trim()) {
    return { error: `${label} doit être une chaîne non vide.` };
  }
  if (value.trim().length > maxLength) {
    return { error: `${label} ne peut pas dépasser ${maxLength} caractères.` };
  }
  return { value: value.trim() };
};

const fail = (res, next, message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return next(error);
};

const generate = async (res, next, prompt, outputCheck, options, transform) => {
  try {
    const result = await geminiService.generateJson(prompt, options);
    if (!result || typeof result !== "object" || Array.isArray(result) || !outputCheck(result)) {
      return fail(res, next, "La réponse de Gemini est incomplète. Réessayez.", 502);
    }
    return res.status(200).json(transform ? transform(result) : result);
  } catch (error) {
    return next(error);
  }
};

exports.correctSentence = (req, res, next) => {
  const { value: text, error } = readText(req.body, "text", "La phrase", 2000);
  if (error) return fail(res, next, error);
  const level = geminiService.validateLevel(req.body?.userLevel) ? req.body.userLevel : "A1";
  const prompt = [
    "Tu es un professeur expert d’italien pour francophones.",
    `Analyse la phrase au niveau CECRL ${level}. Ne prétends pas qu’une phrase est correcte si tu ne peux pas le confirmer.`,
    "Réponds uniquement en JSON valide, sans Markdown, suivant ce schéma :",
    JSON.stringify({
      originalText: text,
      correctedText: "Phrase italienne corrigée",
      genderAlternative: "Variante éventuelle, sinon chaîne vide",
      translation: "Traduction française",
      isCorrect: false,
      errors: [{ original: "segment", correction: "correction", category: "grammar", explanation: "Explication pédagogique en français" }],
      suggestedRevisionQuestion: { prompt: "Consigne en français", blankSentence: "Phrase à compléter en italien", expectedAnswer: "réponse", hint: "Indice en français" },
    }),
    "Les catégories d’erreur autorisées sont grammar, spelling, vocabulary, word_order.",
    "errors peut être un tableau vide si la phrase est correcte. genderAlternative peut être vide.",
    `Phrase de l’apprenant : ${JSON.stringify(text)}`,
  ].join("\n");
  return generate(res, next, prompt, result =>
    typeof result.originalText === "string" &&
    typeof result.correctedText === "string" &&
    typeof result.translation === "string" &&
    typeof result.isCorrect === "boolean" &&
    Array.isArray(result.errors) &&
    result.errors.every(item => item && typeof item.original === "string" &&
      typeof item.correction === "string" && typeof item.explanation === "string") &&
    (!result.suggestedRevisionQuestion ||
      typeof result.suggestedRevisionQuestion.blankSentence === "string")
  );
};

exports.explainPhrase = (req, res, next) => {
  const { value: phrase, error } = readText(req.body, "phrase", "La phrase", 2000);
  if (error) return fail(res, next, error);
  const prompt = [
    "Explique en français une expression ou phrase italienne à un apprenant francophone.",
    "Explique le sens naturel et littéral, la grammaire et le contexte d’usage. Donne deux exemples bilingues.",
    "Réponds uniquement en JSON valide selon ce schéma :",
    JSON.stringify({
      targetPhrase: phrase,
      naturalMeaningFr: "Sens naturel",
      literalMeaningFr: "Sens littéral",
      grammaticalBreakdown: "Explication grammaticale",
      usageContext: "Contexte d’utilisation",
      additionalExamples: [{ italian: "Exemple italien", french: "Traduction française" }],
    }),
    `Expression à expliquer : ${JSON.stringify(phrase)}`,
  ].join("\n");
  return generate(res, next, prompt, result =>
    ["targetPhrase", "naturalMeaningFr", "literalMeaningFr", "grammaticalBreakdown", "usageContext"]
      .every(key => typeof result[key] === "string") &&
    Array.isArray(result.additionalExamples) &&
    result.additionalExamples.every(item => item && typeof item.italian === "string" && typeof item.french === "string")
  );
};

exports.correctParagraph = (req, res, next) => {
  const { value: text, error } = readText(req.body, "text", "Le paragraphe", 5000);
  if (error) return fail(res, next, error);
  const prompt = [
    "Tu es un professeur d’italien et évaluateur CECRL. Corrige le texte soumis sans en changer les idées.",
    "Fournis une correction fidèle et une version plus naturelle. Évalue cinq critères de 0 à 100 et explique chaque note en français.",
    "Réponds uniquement en JSON valide selon ce schéma :",
    JSON.stringify({
      originalText: text,
      simpleCorrectionText: "Correction fidèle",
      naturalImprovedText: "Version plus naturelle",
      estimatedCefrLevel: "A1",
      overallAssessmentFr: "Bilan pédagogique bref",
      criteriaScores: {
        grammarAndConjugation: { score: 0, comment: "Commentaire" },
        spelling: { score: 0, comment: "Commentaire" },
        vocabularyRichness: { score: 0, comment: "Commentaire" },
        syntaxAndCoherence: { score: 0, comment: "Commentaire" },
        naturalness: { score: 0, comment: "Commentaire" },
      },
      detailedErrors: [{ segment: "Extrait exact", correction: "Correction", category: "Grammaire", explanation: "Explication en français" }],
    }),
    `Niveaux autorisés : ${["A1", "A2", "B1", "B2", "C1"].join(", ")}.`,
    `Texte à corriger : ${JSON.stringify(text)}`,
  ].join("\n");
  return generate(res, next, prompt, result =>
    typeof result.originalText === "string" &&
    typeof result.simpleCorrectionText === "string" &&
    typeof result.naturalImprovedText === "string" &&
    geminiService.validateLevel(result.estimatedCefrLevel) &&
    typeof result.overallAssessmentFr === "string" &&
    result.criteriaScores && Object.values(result.criteriaScores).length === 5 &&
    Object.values(result.criteriaScores).every(item =>
      Number.isFinite(item?.score) && item.score >= 0 && item.score <= 100 && typeof item.comment === "string") &&
    Array.isArray(result.detailedErrors) &&
    result.detailedErrors.every(item => item && typeof item.segment === "string" &&
      typeof item.correction === "string" && typeof item.explanation === "string")
  );
};

exports.translateAndExplain = (req, res, next) => {
  const { value: text, error } = readText(req.body, "text", "Le texte", 3000);
  if (error) return fail(res, next, error);
  const sourceLang = req.body?.sourceLang || "fr";
  if (!["fr", "it"].includes(sourceLang)) {
    return fail(res, next, "La langue source doit être fr ou it.");
  }
  const prompt = [
    `Traduis le texte depuis ${sourceLang === "fr" ? "le français" : "l’italien"} et explique les nuances en français.`,
    "Donne une traduction littérale, une traduction naturelle, une variante informelle avec tu et une variante formelle avec Lei, ainsi qu’une note culturelle facultative.",
    "Réponds uniquement en JSON valide selon ce schéma :",
    JSON.stringify({
      sourceText: text,
      sourceLang,
      literalTranslation: "Traduction littérale",
      naturalTranslation: "Traduction naturelle",
      formalityVariants: { informalTu: "Variante informelle", formalLei: "Variante formelle" },
      idiomOrCulturalNote: "Note culturelle facultative",
    }),
    `Texte : ${JSON.stringify(text)}`,
  ].join("\n");
  return generate(res, next, prompt, result =>
    result.sourceText === text &&
    result.sourceLang === sourceLang &&
    typeof result.literalTranslation === "string" &&
    typeof result.naturalTranslation === "string" &&
    typeof result.formalityVariants?.informalTu === "string" &&
    typeof result.formalityVariants?.formalLei === "string"
  );
};

exports.chatInScenario = async (req, res, next) => {
  const { value: userMessage, error } = readText(req.body, "userMessage", "Votre message", 1500);
  if (error) return fail(res, next, error);
  const scenarioId = typeof req.body?.scenarioId === "string" ? req.body.scenarioId : "";
  const level = geminiService.validateLevel(req.body?.userLevel) ? req.body.userLevel : "A1";
  const history = Array.isArray(req.body?.history)
    ? req.body.history.filter(item => item &&
      ["user", "assistant"].includes(item.sender) &&
      typeof item.text === "string" && item.text.length <= 1500).slice(-10)
    : [];
  try {
    const record = scenarioId
      ? await DynamicContent.findOne({ kind: "scenario", key: scenarioId }).lean()
      : null;
    const scenario = record?.data;
    const prompt = [
      "Tu es un partenaire de conversation et professeur bienveillant d’italien.",
      `L’apprenant est au niveau ${level}. Réponds en italien clair adapté à ce niveau, puis fournis une traduction française et un conseil bref.`,
      "Corrige avec tact une erreur importante dans le conseil sans interrompre la conversation.",
      scenario
        ? `Respecte ce scénario : ${scenario.title}. Description : ${scenario.scenarioDescription}. L’apprenant joue : ${scenario.userRoleDescription}. Toi : ${scenario.aiRoleDescription}.`
        : "Poursuis une conversation naturelle sur le sujet amené par l’apprenant.",
      "Réponds uniquement en JSON valide selon ce schéma :",
      JSON.stringify({ text: "Réponse en italien", translation: "Traduction française", feedbackTip: "Conseil pédagogique en français" }),
      `Historique récent : ${JSON.stringify(history)}`,
      `Message de l’apprenant : ${JSON.stringify(userMessage)}`,
    ].join("\n");
    return await generate(res, next, prompt, result =>
      typeof result.text === "string" && result.text.trim() &&
      typeof result.translation === "string" && result.translation.trim() &&
      (result.feedbackTip === undefined || typeof result.feedbackTip === "string"),
    { temperature: 0.7, maxOutputTokens: 1024 });
  } catch (requestError) {
    return next(requestError);
  }
};

exports.generateErrorRevisionQuestions = (req, res, next) => {
  const level = geminiService.validateLevel(req.query?.level || req.body?.userLevel)
    ? (req.query?.level || req.body?.userLevel)
    : "A1";
  const prompt = [
    `Crée trois exercices de révision d’italien de niveau ${level}, variés et adaptés à ce niveau.`,
    "Les distracteurs doivent être plausibles et chaque réponse doit avoir une explication pédagogique en français.",
    "Réponds uniquement en JSON valide avec cette structure :",
    JSON.stringify({
      questions: [{
        id: "rev-1",
        topic: "Thème",
        prompt: "Question en français ou italien",
        options: ["Option A", "Option B", "Option C", "Option D"],
        correctIndex: 0,
        explanation: "Explication française",
      }],
    }),
  ].join("\n");
  return generate(res, next, prompt, result =>
    Array.isArray(result.questions) && result.questions.length === 3 &&
    result.questions.every((question, index) =>
      question && typeof question.topic === "string" && typeof question.prompt === "string" &&
      Array.isArray(question.options) && question.options.length === 4 &&
      question.options.every(option => typeof option === "string" && option.trim()) &&
      Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < 4 &&
      typeof question.explanation === "string" &&
      (question.id === undefined || typeof question.id === "string")
    ),
    { temperature: 0.6, maxOutputTokens: 3072 },
    result => ({
      questions: result.questions.map((question, index) => ({
        ...question,
        id: typeof question.id === "string" && question.id ? question.id : `rev-${index + 1}`,
      })),
    })
  );
};