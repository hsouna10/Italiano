const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

exports.validateLevel = level => LEVELS.includes(level);

exports.generateJson = async (prompt, { temperature = 0.3, maxOutputTokens = 4096 } = {}) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error("Gemini n’est pas configuré. Ajoutez GEMINI_API_KEY dans backend/.env puis redémarrez le backend.");
    error.statusCode = 503;
    throw error;
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(60000),
      }
    );
  } catch (cause) {
    const error = new Error(
      cause.name === "TimeoutError" || cause.name === "AbortError"
        ? "Gemini met trop de temps à répondre. Réessayez avec un texte plus court."
        : "Impossible de joindre Gemini. Vérifiez la connexion du serveur."
    );
    error.statusCode = cause.name === "TimeoutError" || cause.name === "AbortError" ? 504 : 502;
    throw error;
  }

  const responseBody = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(response.status === 429
      ? "Quota Gemini atteint ou requêtes trop fréquentes. Vérifiez votre quota et réessayez plus tard."
      : response.status === 400 || response.status === 403
        ? "Gemini a refusé la requête. Vérifiez votre clé API et le nom du modèle configuré."
        : "Gemini n’a pas pu traiter la demande.");
    error.statusCode = response.status === 429 ? 429 : 502;
    throw error;
  }

  const text = responseBody?.candidates?.[0]?.content?.parts
    ?.map(part => part.text)
    .filter(part => typeof part === "string")
    .join("\n")
    ?.replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  if (!text) {
    const error = new Error("Gemini n’a renvoyé aucun résultat. Reformulez votre demande et réessayez.");
    error.statusCode = 502;
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch {
    const error = new Error("Gemini a renvoyé un résultat invalide. Réessayez.");
    error.statusCode = 502;
    throw error;
  }
};