const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const multer = require("multer");
const cloudinaryService = require("../services/cloudinaryService");

const allowedTypes = {
  ".aac": ["audio/aac", "audio/x-aac"],
  ".flac": ["audio/flac", "audio/x-flac"],
  ".m4a": ["audio/mp4", "audio/x-m4a", "audio/m4a"],
  ".mp3": ["audio/mpeg", "audio/mp3"],
  ".ogg": ["audio/ogg", "application/ogg"],
  ".opus": ["audio/opus", "audio/ogg"],
  ".wav": ["audio/wav", "audio/x-wav", "audio/wave"],
  ".weba": ["audio/webm"],
};

const upload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: {
    fileSize: 100 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedTypes[extension]?.includes(file.mimetype)) {
      const error = new Error("Format audio non accepté. Utilisez MP3, M4A, WAV, OGG, OPUS, AAC, FLAC ou WebA.");
      error.statusCode = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});

exports.uploadMiddleware = (req, res, next) => {
  if (!cloudinaryService.isConfigured()) {
    const error = new Error("Cloudinary n’est pas configuré. Renseignez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET.");
    error.statusCode = 503;
    return next(error);
  }

  upload.single("audio")(req, res, error => {
    if (error instanceof multer.MulterError) {
      error.statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      if (error.code === "LIMIT_FILE_SIZE") {
        error.message = "Le fichier audio dépasse la limite de 100 Mo.";
      }
    }
    next(error);
  });
};

exports.uploadMusic = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ message: "Sélectionnez un fichier audio à envoyer." });
  }

  try {
    const audioUrl = await cloudinaryService.uploadMedia(req.file, "music");
    return res.status(201).json({ audioUrl });
  } catch (error) {
    error.statusCode = 502;
    error.message = "Le téléversement du fichier audio vers Cloudinary a échoué.";
    return next(error);
  } finally {
    await fs.promises.rm(req.file.path, { force: true }).catch(error => {
      console.error("Impossible de supprimer le fichier audio temporaire.", error);
    });
  }
};
