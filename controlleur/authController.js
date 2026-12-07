
const User = require("../model/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const emailService = require("../services/emailService");

// Générer un token JWT
const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET n'est pas configuré.");
  }

  return jwt.sign({ id: user._id, ver: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// Formater les données publiques de l'utilisateur
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  italianLevel: user.italianLevel,
  preferredLanguage: user.preferredLanguage,
  streakDays: user.streakDays,
  xpPoints: user.xpPoints,
  gems: user.gems,
  completedLessons: user.completedLessons,
  studiedMinutes: user.studiedMinutes,
  learningGoals: user.learningGoals,
});

const hashVerificationCode = code =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(code).digest("hex");

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const body = req.body || {};
    const {
      name,
      email,
      password,
      italianLevel,
      preferredLanguage,
      learningGoals,
    } = body;

    if (typeof name !== "string" || !name.trim() ||
      typeof email !== "string" || !email.trim() ||
      typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "Le nom, l'email et le mot de passe sont obligatoires.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Le mot de passe doit contenir au moins 8 caractères.",
      });
    }

    if (!emailService.isConfigured()) {
      return res.status(503).json({
        message: "L’inscription nécessite une configuration SMTP pour vérifier l’adresse e-mail. Configurez SMTP dans backend/.env.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Cette adresse email est déjà utilisée.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const verificationCode = crypto.randomInt(100000, 1000000).toString();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      emailVerified: false,
      emailVerificationTokenHash: hashVerificationCode(verificationCode),
      emailVerificationExpires: new Date(Date.now() + 10 * 60 * 1000),
      italianLevel,
      preferredLanguage,
      learningGoals,
    });

    try {
      await emailService.sendVerificationCode({
        email: user.email,
        name: user.name,
        code: verificationCode,
      });
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      return next(error);
    }

    return res.status(202).json({
      message: "Compte créé. Saisissez le code à 6 chiffres envoyé à votre adresse e-mail pour vérifier votre compte.",
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "L'email et le mot de passe sont obligatoires.",
      });
    }

    // Le mot de passe est select:false dans le modèle User.
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password +tokenVersion");

    if (!user) {
      return res.status(401).json({
        message: "Email ou mot de passe incorrect.",
      });
    }

    const passwordIsValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        message: "Email ou mot de passe incorrect.",
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        message: "Vérifiez votre adresse e-mail avant de vous connecter.",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      message: "Connexion réussie.",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { email, code } = req.body || {};
    if (typeof email !== "string" || typeof code !== "string" || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Saisissez l’adresse e-mail et le code à 6 chiffres reçu." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select("+emailVerificationTokenHash +emailVerificationExpires");
    if (!user || !user.emailVerificationTokenHash ||
      !user.emailVerificationExpires || user.emailVerificationExpires <= new Date()) {
      return res.status(400).json({ message: "Code de vérification invalide ou expiré. Demandez un nouveau code." });
    }

    const codeHash = Buffer.from(hashVerificationCode(code), "hex");
    const storedHash = Buffer.from(user.emailVerificationTokenHash, "hex");
    if (storedHash.length !== codeHash.length || !crypto.timingSafeEqual(storedHash, codeHash)) {
      return res.status(400).json({ message: "Code de vérification incorrect." });
    }
    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();
    return res.status(200).json({ message: "Adresse e-mail vérifiée. Vous pouvez maintenant vous connecter." });
  } catch (error) {
    return next(error);
  }
};

exports.resendVerification = async (req, res, next) => {
  const email = req.body?.email;
  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({ message: "Saisissez une adresse e-mail valide." });
  }
  if (!emailService.isConfigured()) {
    return res.status(503).json({
      message: "La vérification de l’adresse e-mail nécessite une configuration SMTP sur le serveur.",
    });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (user && !user.emailVerified) {
      const code = crypto.randomInt(100000, 1000000).toString();
      user.emailVerificationTokenHash = hashVerificationCode(code);
      user.emailVerificationExpires = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();
      await emailService.sendVerificationCode({
        email: user.email,
        name: user.name,
        code,
      });
    }

    return res.status(200).json({
      message: "Si un compte non vérifié existe pour cette adresse, un code de vérification vient d’être envoyé.",
    });
  } catch (error) {
    return next(error);
  }
};

exports.requestPasswordReset = async (req, res, next) => {
  const email = req.body?.email;
  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({ message: "Saisissez une adresse e-mail valide." });
  }
  if (!emailService.isConfigured()) {
    return res.status(503).json({
      message: "La récupération du mot de passe nécessite une configuration SMTP sur le serveur.",
    });
  }
  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (user && user.emailVerified) {
      const token = crypto.randomBytes(32).toString("base64url");
      user.passwordResetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
      user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();
      await emailService.sendPasswordResetLink({
        email: user.email,
        name: user.name,
        token,
      });
    }
    return res.status(200).json({
      message: "Si un compte vérifié existe pour cette adresse, un lien de récupération vient d’être envoyé.",
    });
  } catch (error) {
    return next(error);
  }
};

exports.resetPassword = async (req, res, next) => {
  const { token, password } = req.body || {};
  if (typeof token !== "string" || token.length < 32 || token.length > 200) {
    return res.status(400).json({ message: "Le lien de récupération est invalide ou incomplet." });
  }
  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
  }
  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select("+passwordResetTokenHash +passwordResetExpires +tokenVersion");
    if (!user) {
      return res.status(400).json({ message: "Ce lien de récupération est invalide ou expiré." });
    }
    user.password = await bcrypt.hash(password, 12);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    return res.status(200).json({ message: "Mot de passe modifié. Vous pouvez vous connecter avec votre nouveau mot de passe." });
  } catch (error) {
    return next(error);
  }
};
