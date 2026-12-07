
const jwt = require("jsonwebtoken");
const User = require("../model/User");

exports.protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentification requise.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("+tokenVersion");

    if (!user) {
      return res.status(401).json({
        message: "Utilisateur introuvable.",
      });
    }
    if ((decoded.ver || 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({ message: "Session révoquée. Veuillez vous reconnecter." });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      italianLevel: user.italianLevel,
    };

    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        message: "Token invalide ou expiré.",
      });
    }

    next(error);
  }
};

exports.requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Accès réservé aux administrateurs.",
    });
  }

  next();
};

exports.requireAdminOrEditor = (req, res, next) => {
  if (!["admin", "editor"].includes(req.user?.role)) {
    return res.status(403).json({
      message: "Accès réservé aux administrateurs et responsables.",
    });
  }
  next();
};
