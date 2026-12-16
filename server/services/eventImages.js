import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileTypeFromBuffer } from 'file-type';
import multer from 'multer';

export const eventImageDirectory = process.env.UPLOAD_DIR
  ? resolve(process.env.UPLOAD_DIR)
  : resolve(import.meta.dirname, '../../uploads');
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 4, fieldSize: 1024, fieldNestingDepth: 0 }
}).single('image');

export function readEventForm(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return res.status(415).json({ error: 'Pateikite renginio formą su nuotrauka.' });
  }

  upload(req, res, error => {
    if (!error) return next();

    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Nuotrauka turi būti ne didesnė nei 5 MB.' });
    }

    res.status(400).json({ error: 'Netinkami renginio formos duomenys.' });
  });
}

export async function saveEventImage(file) {
  if (!file?.buffer.length) return null;

  const type = await fileTypeFromBuffer(file.buffer).catch(() => undefined);
  if (!imageTypes.has(type?.mime)) return null;

  const filename = randomUUID() + '.' + type.ext;
  await mkdir(eventImageDirectory, { recursive: true });

  try {
    await writeFile(resolve(eventImageDirectory, filename), file.buffer, { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') {
      await deleteEventImage(filename).catch(console.error);
    }
    throw error;
  }

  return filename;
}

export async function deleteEventImage(filename) {
  const path = resolve(eventImageDirectory, filename);
  if (dirname(path) !== eventImageDirectory) {
    throw new Error('Netinkamas renginio nuotraukos kelias.');
  }

  await rm(path, { force: true });
}
