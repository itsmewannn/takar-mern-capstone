const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const prefix = file.fieldname === 'foodImage' ? 'meal' : 'doc';
    cb(null, `${prefix}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'foodImage') {
    const allowedImg = /jpeg|jpg|png|webp/;
    const extValid = allowedImg.test(path.extname(file.originalname).toLowerCase());
    const mimeValid = allowedImg.test(file.mimetype);
    if (extValid && mimeValid) {
      return cb(null, true);
    }
    return cb(new Error('Foto makanan harus berupa file JPG, PNG, atau WEBP.'));
  }

  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extValid = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimeValid = allowedTypes.test(file.mimetype);
  if (extValid && mimeValid) {
    cb(null, true);
  } else {
    cb(new Error('Hanya file PDF, JPG, atau PNG yang diperbolehkan.'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // Maks 8MB
  fileFilter,
});

module.exports = upload;
