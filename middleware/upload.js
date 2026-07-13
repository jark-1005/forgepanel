import multer from "multer";

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(
      null,
      "storage/uploads"
    );
  },

  filename(req, file, cb) {
    const uniqueName =
      `${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}`;

    cb(
      null,
      `${uniqueName}-${file.originalname}`
    );
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize:
      1024 * 1024 * 500,
  },
});

export default upload;