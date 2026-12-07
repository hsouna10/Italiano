const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const multer = require("multer");
const cloudinaryService = require("../services/cloudinaryService");

const allowedTypes = {
  ".mp4": "video/mp4",
  ".m4v": "video/x-m4v",
  ".mov": "video/quicktime",
  ".ogv": "video/ogg",
  ".webm": "video/webm",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: os.tmpdir(),
    filename: (req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: {
    fileSize: 500 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (allowedTypes[extension] !== file.mimetype) {
      const error = new Error("Format vidéo non accepté. Utilisez MP4, M4V, MOV, OGV ou WebM.");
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

  upload.single("video")(req, res, error => {
    if (error instanceof multer.MulterError) {
      error.statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      if (error.code === "LIMIT_FILE_SIZE") {
        error.message = "La vidéo dépasse la limite de 500 Mo.";
      }
    }
    next(error);
  });
};

exports.uploadVideo = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ message: "Sélectionnez un fichier vidéo à envoyer." });
  }

  try {
    const videoUrl = await cloudinaryService.uploadMedia(req.file, "videos");
    return res.status(201).json({ videoUrl });
  } catch (error) {
    error.statusCode = 502;
    error.message = "Le téléversement de la vidéo vers Cloudinary a échoué.";
    return next(error);
  } finally {
    await fs.promises.rm(req.file.path, { force: true }).catch(error => {
      console.error("Impossible de supprimer le fichier vidéo temporaire.", error);
    });
  }
};
