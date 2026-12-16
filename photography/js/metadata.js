const EXIF_URL = 'https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.esm.js';
const EXIF_TAGS = [
  'Make', 'Model', 'LensModel', 'ExposureTime', 'ISO', 'FNumber',
  'FocalLength', 'DateTimeOriginal', 'ExposureCompensation'
];

let exifrPromise;

function loadExifr() {
  exifrPromise ??= import(EXIF_URL);
  return exifrPromise;
}

function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

function formatExposure(value) {
  if (!hasValue(value)) return '';
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return String(value);
  if (seconds >= 1) return `${Number(seconds.toFixed(2))}s`;
  const denominator = Math.round(1 / seconds);
  return denominator > 0 ? `1/${denominator}s` : `${seconds}s`;
}

function formatDate(value) {
  if (!hasValue(value)) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function mergedValue(manual, exif) {
  return hasValue(manual) ? { value: manual, source: 'Manual' }
    : hasValue(exif) ? { value: exif, source: 'EXIF' }
      : null;
}

export function getCaptureMetadata(photo, exif = {}) {
  const camera = photo.camera ?? {};
  const merged = [
    ['Device', camera.device, exif.Make],
    ['Camera model', camera.model, exif.Model],
    ['Lens', camera.lens, exif.LensModel],
    ['Shutter speed', camera.shutterSpeed, formatExposure(exif.ExposureTime)],
    ['ISO', camera.iso, exif.ISO],
    ['Aperture', camera.aperture, hasValue(exif.FNumber) ? `f/${exif.FNumber}` : null],
    ['Focal length', camera.focalLength, hasValue(exif.FocalLength) ? `${exif.FocalLength} mm` : null],
    ['Date taken', photo.dateTaken, formatDate(exif.DateTimeOriginal)],
    ['Exposure compensation', camera.exposureCompensation, hasValue(exif.ExposureCompensation) ? `${exif.ExposureCompensation} EV` : null]
  ];
  return merged.map(([label, manual, extracted]) => {
    const result = mergedValue(manual, extracted);
    return result ? { label, ...result } : null;
  }).filter(Boolean);
}

export async function readOriginalExif(path) {
  if (!path) return { values: {}, available: false };
  try {
    const { default: exifr } = await loadExifr();
    const imageUrl = new URL(path, document.baseURI);
    if (imageUrl.origin !== location.origin) {
      return { values: {}, available: false, reason: 'EXIF is only read from same-origin originals.' };
    }
    const values = await exifr.parse(imageUrl.href, { pick: EXIF_TAGS, gps: false });
    return { values: values ?? {}, available: Boolean(values) };
  } catch {
    return { values: {}, available: false, reason: 'EXIF could not be read for this file; manual values are shown where available.' };
  }
}
