const PushSubscription = require("../model/PushSubscription");
const pushNotificationService = require("../services/pushNotificationService");

exports.getPublicKey = (_req, res) => {
  const publicKey = pushNotificationService.getPublicKey();
  if (!publicKey) {
    return res.status(503).json({
      message: "Les notifications push ne sont pas configurées sur le serveur.",
    });
  }
  return res.status(200).json({ publicKey });
};

exports.subscribe = async (req, res, next) => {
  const subscription = req.body?.subscription;
  if (!subscription || typeof subscription !== "object" ||
    typeof subscription.endpoint !== "string" ||
    !/^https:\/\//i.test(subscription.endpoint) ||
    typeof subscription.keys?.p256dh !== "string" ||
    typeof subscription.keys?.auth !== "string") {
    return res.status(400).json({ message: "L’abonnement aux notifications est invalide." });
  }
  if (!pushNotificationService.isConfigured()) {
    return res.status(503).json({ message: "Les notifications push ne sont pas configurées sur le serveur." });
  }
  try {
    await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        $set: {
          userId: req.user.id,
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.keys.p256dh,
            auth: subscription.keys.auth,
          },
        },
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    );
    return res.status(201).json({ message: "Notifications push activées sur cet appareil." });
  } catch (error) {
    return next(error);
  }
};

exports.unsubscribe = async (req, res, next) => {
  const endpoint = req.body?.endpoint;
  if (typeof endpoint !== "string" || !/^https:\/\//i.test(endpoint)) {
    return res.status(400).json({ message: "L’adresse de l’abonnement est invalide." });
  }
  try {
    await PushSubscription.deleteOne({ endpoint, userId: req.user.id });
    return res.status(200).json({ message: "Notifications désactivées sur cet appareil." });
  } catch (error) {
    return next(error);
  }
};

exports.sendTest = async (req, res, next) => {
  try {
    const result = await pushNotificationService.sendToUser(req.user.id, {
      title: "Notifications activées",
      body: "Parla peut maintenant vous informer des nouveautés et de votre progression.",
      url: "/",
    });
    return res.status(200).json({ sent: result.sent });
  } catch (error) {
    return next(error);
  }
};

exports.broadcast = async (req, res, next) => {
  const { title, body } = req.body || {};
  if (typeof title !== "string" || !title.trim() || title.length > 100 ||
    typeof body !== "string" || !body.trim() || body.length > 300) {
    return res.status(400).json({ message: "Le titre (100 caractères max.) et le message (300 caractères max.) sont obligatoires." });
  }
  try {
    const result = await pushNotificationService.sendToAllStudents({
      title: title.trim(),
      body: body.trim(),
      url: "/",
    });
    return res.status(200).json({ sent: result.sent });
  } catch (error) {
    return next(error);
  }
};