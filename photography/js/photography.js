import { initGallery } from './gallery.js';
import { initPhotoDetail } from './photo-detail.js';

const byId = id => document.getElementById(id);

function isLocalImagePath(path) {
  if (typeof path !== 'string' || !path.trim()) return false;
  try {
    const url = new URL(path, document.baseURI);
    return url.origin === location.origin && ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
}

const elements = {
  frame: byId('comparison'),
  editingViewer: byId('editing-viewer'),
  originalViewer: byId('original-viewer'),
  singleImage: byId('single-photo-image'),
  singleCaption: byId('single-photo-caption'),
  viewerHint: byId('viewer-hint'),
  editingCard: byId('editing-card'),
  editingEmpty: byId('editing-empty'),
  photoNotesCard: byId('photo-notes-card'),
  photoNotes: byId('photo-notes'),
  originalWrap: byId('comparison-original-wrap'),
  divider: byId('comparison-divider'),
  range: byId('comparison-range'),
  original: byId('comparison-original'),
  edited: byId('comparison-edited'),
  position: byId('dialog-position'),
  previous: byId('previous-photo'),
  next: byId('next-photo'),
  fullscreen: byId('fullscreen-photo'),
  close: byId('close-dialog'),
  title: byId('detail-title'),
  description: byId('detail-description'),
  category: byId('detail-category'),
  statusBadge: byId('detail-status-badge'),
  location: byId('detail-location'),
  date: byId('frame-date'),
  tags: byId('frame-tags'),
  software: byId('editing-software'),
  editDate: byId('editing-date'),
  profile: byId('editing-profile'),
  summary: byId('editing-summary'),
  notes: byId('editing-notes'),
  settings: byId('editing-settings'),
  metadata: byId('metadata-list'),
  metadataSource: byId('metadata-source'),
  status: byId('dialog-status')
};

byId('current-year').textContent = String(new Date().getFullYear());
const dialog = byId('photo-dialog');
const galleryStatus = byId('gallery-status');

try {
  const response = await fetch('data/photos.json');
  if (!response.ok) throw new Error(`Photo data request failed (${response.status}).`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new TypeError('Photo data must be a JSON array.');

  const ids = new Set();
  const photos = data.filter(photo => {
    const validStatus = ['original', 'original_with_notes', 'edited'].includes(photo?.editStatus);
    const hasRequiredImages = photo?.editStatus === 'edited'
      ? isLocalImagePath(photo.images?.original) && isLocalImagePath(photo.images?.edited)
      : isLocalImagePath(photo?.images?.original);
    const valid = validStatus && typeof photo.id === 'string' && photo.id.trim() && !ids.has(photo.id)
      && typeof photo.title === 'string' && photo.title.trim() && hasRequiredImages;
    if (!valid) return false;
    ids.add(photo.id);
    if (typeof photo.category !== 'string') photo.category = '';
    for (const optionalPath of ['thumbnail', 'thumbnail2x']) {
      if (photo.images[optionalPath] && !isLocalImagePath(photo.images[optionalPath])) {
        delete photo.images[optionalPath];
      }
    }
    return true;
  });

  const skippedEntries = data.length - photos.length;

  const openDetail = initPhotoDetail({ photos, dialog, elements });
  initGallery({
    photos,
    grid: byId('photo-grid'),
    filters: byId('category-filters'),
    statusFilters: byId('photo-status-filters'),
    status: galleryStatus,
    count: byId('photo-count'),
    featured: byId('featured-photo'),
    caption: byId('featured-caption'),
    onSelect: (photo, index, visiblePhotos) => openDetail(photo, index, visiblePhotos)
  });
  if (skippedEntries) {
    galleryStatus.textContent += ` ${skippedEntries} incomplete, duplicate, or invalid-path ${skippedEntries === 1 ? 'entry was' : 'entries were'} skipped.`;
  }
} catch {
  galleryStatus.textContent = 'The photography collection could not be loaded. Check data/photos.json and open the page through a local server or deployed website.';
}
