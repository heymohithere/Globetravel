const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

let storage;

if (
  process.env.CLOUD_NAME &&
  process.env.CLOUD_API_KEY &&
  process.env.CLOUD_API_SECRET
) {
  storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: "GlobeTravel_Images",
      allowed_formats: ["jpg", "jpeg", "png"],
      transformation: [{ width: 1000, height: 600, crop: "fill" }],
    },
  });
  console.log("Using Cloudinary for uploads");
} else {
  const localUploadPath = path.join(__dirname, "uploads");
  if (!fs.existsSync(localUploadPath)) fs.mkdirSync(localUploadPath, { recursive: true });

  storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, localUploadPath),
    filename: (req, file, cb) => {
      const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, file.fieldname + "-" + unique + path.extname(file.originalname));
    },
  });
  console.log("Using local uploads folder:", localUploadPath);
}

module.exports = { cloudinary, storage };
