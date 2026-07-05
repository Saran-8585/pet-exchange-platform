const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const crypto = require('crypto');
const { MAX_FILE_SIZE, ALLOWED_MIME_TYPES } = require('../config/constants');
const ApiError = require('../utils/ApiError');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ApiError(400, 'Only JPEG, PNG and WebP images are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE }
});

const processProfilePhoto = async (req, res, next) => {
  if (!req.file) return next();

  try {
    const userId = req.user.userId;
    const ext = '.webp';
    const filename = `${userId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const uploadPath = path.join(__dirname, '..', 'uploads', 'profiles');

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    const filePath = path.join(uploadPath, filename);

    await sharp(req.file.buffer)
      .resize(800, 800, { fit: 'cover', position: 'center' })
      .webp({ quality: 80 })
      .toFile(filePath);

    req.processedPhoto = `/uploads/profiles/${filename}`;
    next();
  } catch (error) {
    next(new ApiError(500, 'Failed to process image'));
  }
};

const processPetPhotos = async (req, res, next) => {
  if (!req.files || req.files.length === 0) return next();

  try {
    const userId = req.user.userId;
    const uploadPath = path.join(__dirname, '..', 'uploads', 'pets');

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    req.processedPhotos = [];

    for (const file of req.files) {
      const filename = `${userId}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.webp`;
      const filePath = path.join(uploadPath, filename);

      await sharp(file.buffer)
        .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(filePath);

      req.processedPhotos.push(`/uploads/pets/${filename}`);
    }

    next();
  } catch (error) {
    next(new ApiError(500, 'Failed to process images'));
  }
};

const uploadSingle = upload.single('photo');
const uploadMulti = upload.array('photos', 4);

module.exports = { uploadSingle, uploadMulti, processProfilePhoto, processPetPhotos };
