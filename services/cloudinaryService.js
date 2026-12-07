const crypto = require("node:crypto");
const { createReadStream } = require("node:fs");
const { pipeline } = require("node:stream/promises");
const cloudinary = require("cloudinary").v2;

const isConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

const uploadMedia = async (file, folder) => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, url) => {
      if (settled) return;
      settled = true;
      if (error) return reject(error);
      return resolve(url);
    };

    const uploadStream = cloudinary.uploader.upload_chunked_stream(
      {
        chunk_size: 20 * 1024 * 1024,
        folder: `italiano-ai/${folder}`,
        public_id: crypto.randomUUID(),
        resource_type: "video",
      },
      (error, result) => {
        if (error) return finish(error);
        if (!result?.secure_url) {
          return finish(new Error("Cloudinary n’a pas retourné d’URL pour le fichier envoyé."));
        }
        return finish(null, result.secure_url);
      }
    );

    pipeline(createReadStream(file.path), uploadStream).catch(finish);
  });
};

module.exports = { isConfigured, uploadMedia };
