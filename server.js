const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const os = require('os');
const potrace = require('potrace');

const app = express();
const PORT = process.env.PORT || 3000;

const uploadDir = path.join(os.tmpdir(), 'trace-beaver-uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: ALLOWED_ORIGIN,
    methods: ['POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    maxAge: 86400
  })
);

const MAX_COLOR_STEPS = 8;
const COLOR_STEPS = Math.max(2, Math.min(parseInt(process.env.TRACE_COLOR_STEPS || '4', 10) || 4, MAX_COLOR_STEPS));
const POSTERIZER_OPTIONS = {
  steps: COLOR_STEPS,
  background: process.env.TRACE_BACKGROUND || '#00000000',
  color: 'auto'
};

const upload = multer({
  dest: uploadDir
});

function traceImage(filePath) {
  return new Promise((resolve, reject) => {
    const posterizer = new potrace.Posterizer(POSTERIZER_OPTIONS);
    posterizer.loadImage(filePath, (err) => {
      if (err) {
        return reject(err);
      }
      try {
        const svg = posterizer.getSVG();
        resolve(svg);
      } catch (parseErr) {
        reject(parseErr);
      }
    });
  });
}

async function cleanupTempFile(filePath) {
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    console.warn(`Cleanup failed for ${filePath}:`, err.message);
  }
}

app.post('/trace', upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Provide PNG or JPEG image.' });
  }

  const tempPath = req.file.path;
  console.info(`Received file ${req.file.originalname}, tracing...`);

  try {
    const svg = await traceImage(tempPath);
    res.setHeader('Content-Type', 'image/svg+xml');
    return res.send(svg);
  } catch (err) {
    console.error('Potrace failed:', err.message);
    return res.status(500).json({ error: 'Unable to convert image. Ensure it is a valid raster file.' });
  } finally {
    await cleanupTempFile(tempPath);
  }
});

app.use((err, req, res, next) => {
  console.error('Unexpected error:', err);
  res.status(500).json({ error: 'Unexpected server error' });
});

app.listen(PORT, () => {
  console.log(`Trace server listening on port ${PORT}`);
});
