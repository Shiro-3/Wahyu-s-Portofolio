function makeFilter(label, key, value, active = false) {
  const button = document.createElement('button');
  button.className = 'filter-button';
  button.type = 'button';
  button.dataset[key] = value;
  button.textContent = label;
  button.setAttribute('aria-pressed', String(active));
  return button;
}

function displayImage(photo) {
  return photo.images.thumbnail || (photo.editStatus === 'edited' ? photo.images.edited : photo.images.original);
}

function photoButton(photo, index, visiblePhotos, onSelect) {
  const button = document.createElement('button');
  button.className = 'photo-card';
  button.type = 'button';
  button.setAttribute('aria-label', `View ${photo.title}, ${photo.category ?? 'photograph'}`);

  const image = document.createElement('img');
  image.alt = photo.alt || photo.title;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.sizes = '(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw';
  if (photo.images.thumbnail && photo.images.thumbnail2x) {
    image.srcset = `${photo.images.thumbnail} 1x, ${photo.images.thumbnail2x} 2x`;
  }
  let usingFallback = false;
  image.addEventListener('error', () => {
    const fallback = photo.editStatus === 'edited' ? photo.images.edited : photo.images.original;
    if (!usingFallback && image.src !== new URL(fallback, document.baseURI).href) {
      usingFallback = true;
      image.removeAttribute('srcset');
      image.src = fallback;
      return;
    }
    button.remove();
    onSelect.reportUnavailable(photo.title);
  });
  image.src = displayImage(photo);

  const overlay = document.createElement('span');
  overlay.className = 'photo-card-copy';
  const category = document.createElement('span');
  category.className = 'photo-card-category';
  category.textContent = photo.category || 'Photograph';
  const title = document.createElement('span');
  title.className = 'photo-card-title';
  title.textContent = photo.title;
  const date = document.createElement('span');
  date.className = 'photo-card-date';
  date.textContent = photo.dateTaken || '';
  const badge = document.createElement('span');
  badge.className = `photo-status-badge ${photo.editStatus === 'edited' ? 'is-edited' : 'is-original'}`;
  badge.textContent = photo.editStatus === 'edited' ? 'Edited Photograph' : 'Original Photograph';

  overlay.append(category, title, date);
  button.append(image, badge, overlay);
  button.addEventListener('click', () => onSelect(photo, index, visiblePhotos));
  return button;
}

export function initGallery({ photos, grid, filters, statusFilters, status, count, featured, caption, onSelect }) {
  const categories = [...new Set(photos.map(photo => photo.category).filter(category => typeof category === 'string' && category.trim()))]
    .sort((a, b) => a.localeCompare(b));
  const statusButtons = [
    makeFilter('All Photos', 'editStatus', 'all', true),
    makeFilter('Original', 'editStatus', 'original'),
    makeFilter('Edited', 'editStatus', 'edited')
  ];
  const categoryButtons = [
    makeFilter('All Categories', 'categoryFilter', 'all', true),
    ...categories.map(category => makeFilter(category, 'categoryFilter', category))
  ];
  statusFilters.replaceChildren(...statusButtons);
  filters.replaceChildren(...categoryButtons);
  count.textContent = String(photos.length);

  const heroPhoto = photos.find(photo => photo.featured) ?? photos[0];
  if (heroPhoto) {
    const image = document.createElement('img');
    image.className = 'featured-image';
    image.alt = heroPhoto.alt || heroPhoto.title;
    image.fetchPriority = 'high';
    image.decoding = 'async';
    image.width = 1200;
    image.height = 900;
    if (heroPhoto.images.thumbnail && heroPhoto.images.thumbnail2x) {
      image.srcset = `${heroPhoto.images.thumbnail} 1x, ${heroPhoto.images.thumbnail2x} 2x`;
      image.sizes = '(max-width: 600px) 100vw, 40vw';
    }
    let usingFallback = false;
    image.addEventListener('error', () => {
      const fallback = heroPhoto.editStatus === 'edited' ? heroPhoto.images.edited : heroPhoto.images.original;
      if (!usingFallback && image.src !== new URL(fallback, document.baseURI).href) {
        usingFallback = true;
        image.removeAttribute('srcset');
        image.src = fallback;
        return;
      }
      image.remove();
      caption.textContent = 'The featured image could not be loaded. Check its path in photos.json.';
    });
    image.src = displayImage(heroPhoto);
    featured.prepend(image);
    caption.textContent = heroPhoto.title;
  }

  let activeStatus = 'all';
  let activeCategory = 'all';

  function render() {
    const visiblePhotos = photos.filter(photo =>
      (activeStatus === 'all' || (activeStatus === 'edited'
        ? photo.editStatus === 'edited'
        : photo.editStatus !== 'edited'))
      && (activeCategory === 'all' || photo.category === activeCategory)
    );
    grid.replaceChildren();
    if (!photos.length) {
      status.textContent = 'The journal is ready for its first photograph. Add an entry to data/photos.json to begin.';
      return;
    }
    status.textContent = visiblePhotos.length
      ? `${visiblePhotos.length} ${visiblePhotos.length === 1 ? 'photo' : 'photos'}`
      : 'No photographs match these filters.';
    visiblePhotos.forEach((photo, index) => grid.append(photoButton(photo, index, visiblePhotos, onSelect)));
  }

  statusFilters.addEventListener('click', event => {
    const button = event.target.closest('button[data-edit-status]');
    if (!button) return;
    activeStatus = button.dataset.editStatus;
    statusButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    render();
  });

  filters.addEventListener('click', event => {
    const button = event.target.closest('button[data-category-filter]');
    if (!button) return;
    activeCategory = button.dataset.categoryFilter;
    categoryButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    render();
  });

  onSelect.reportUnavailable = title => {
    status.textContent = `Could not load an image for “${title}”. Check the image paths in photos.json.`;
  };
  render();
}
