const express = require("express");
const multer = require("multer");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const upload = multer({
  storage: multer.diskStorage({
    destination: "public/uploads",
    filename: (_req, file, done) => done(null, `${Date.now()}-${file.originalname}`),
  }),
});

// Photo that goes with a product review. Everyone sees it on the product page.
router.post("/", requireAuth, upload.single("photo"), (req, res) => {
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

module.exports = router;
