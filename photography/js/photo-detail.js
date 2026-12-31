import { getCaptureMetadata, readOriginalExif } from './metadata.js';
import { initComparison } from './before-after.js';

function setText(element, value) {
  element.textContent = value ?? '';
  element.hidden = !value;
}

function addMetadataRow(list, item) {
  const wrapper = document.createElement('div');
  wrapper.className = 'metadata-row';
  const label = document.createElement('dt');
  label.textContent = item.label;
  const value = document.createElement('dd');
  value.textContent = String(item.value);
  const source = document.createElement('span');
  source.className = 'metadata-value-source';
  source.textContent = item.source;
  wrapper.append(label, value, source);
  list.append(wrapper);
}

function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

function hasParameterValue(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.trim() !== '';
  return typeof value === 'boolean';
}

function displayName(value, fallback = '') {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') return value.name || value.label || value.title || fallback;
  return fallback;
}

function addDescription(parent, description) {
  if (typeof description !== 'string' || !description.trim()) return;
  const note = document.createElement('p');
  note.className = 'setting-description';
  note.textContent = description;
  parent.append(note);
}

function colorDetails(source) {
  const indicator = source?.colorIndicator ?? source?.color;
  if (typeof indicator === 'string') {
    return { color: indicator, label: source?.colorName || '' };
  }
  if (indicator && typeof indicator === 'object') {
    return {
      color: indicator.color || indicator.hex || indicator.value || '',
      label: indicator.name || indicator.label || source?.colorName || ''
    };
  }
  return { color: '', label: source?.colorName || '' };
}

function appendContext(parent, source) {
  const { color, label } = colorDetails(source);
  const hasValidColor = typeof color === 'string' && typeof CSS !== 'undefined' && CSS.supports('color', color);
  const targetArea = typeof source?.targetArea === 'string' ? source.targetArea : '';
  if (!hasValidColor && !label && !targetArea) return;

  const context = document.createElement('div');
  context.className = 'setting-context';
  if (hasValidColor) {
    const swatch = document.createElement('span');
    swatch.className = 'setting-color-indicator';
    swatch.style.backgroundColor = color;
    swatch.setAttribute('aria-hidden', 'true');
    context.append(swatch);
  }
  if (label) {
    const colorLabel = document.createElement('span');
    colorLabel.className = 'setting-color-label';
    colorLabel.textContent = label;
    context.append(colorLabel);
  }
  if (targetArea) {
    const target = document.createElement('span');
    target.className = 'setting-target-area';
    target.textContent = `Target: ${targetArea}`;
    context.append(target);
  }
  parent.append(context);
}

function appendParameters(parent, parameters) {
  if (!Array.isArray(parameters)) return 0;
  const available = parameters.filter(parameter => parameter && typeof parameter.name === 'string'
    && parameter.name.trim() && hasParameterValue(parameter.value));
  if (!available.length) return 0;

  const list = document.createElement('dl');
  list.className = 'setting-parameters';
  available.forEach(parameter => {
    const row = document.createElement('div');
    row.className = 'setting-parameter';
    const name = document.createElement('dt');
    name.textContent = parameter.name;
    appendContext(name, parameter);
    const value = document.createElement('dd');
    value.textContent = `${String(parameter.value)}${hasValue(parameter.unit) ? ` ${parameter.unit}` : ''}`;
    row.append(name, value);
    addDescription(row, parameter.description);
    list.append(row);
  });
  parent.append(list);
  return available.length;
}

function appendGroups(parent, groups, headingTag = 'h5') {
  if (!Array.isArray(groups)) return 0;
  let rendered = 0;
  groups.forEach(groupData => {
    if (!groupData || typeof groupData !== 'object') return;
    const parameters = Array.isArray(groupData.parameters) ? groupData.parameters : [];
    const usableParameters = parameters.some(parameter => parameter && typeof parameter.name === 'string'
      && parameter.name.trim() && hasParameterValue(parameter.value));
    if (!usableParameters && !groupData.description && !groupData.targetArea && !groupData.colorIndicator && !groupData.color) return;

    const group = document.createElement('section');
    group.className = 'setting-group';
    const heading = document.createElement(headingTag);
    heading.className = 'setting-group-title';
    heading.textContent = displayName(groupData.name || groupData.label, 'Adjustments');
    group.append(heading);
    appendContext(group, groupData);
    addDescription(group, groupData.description);
    appendParameters(group, parameters);
    parent.append(group);
    rendered += 1;
  });
  return rendered;
}

function appendGradingGroups(parent, groups) {
  if (!Array.isArray(groups)) return 0;
  const toneOrder = ['highlights', 'midtones', 'shadows'];
  const tones = toneOrder.map(name => groups.find(group => displayName(group?.name || group?.label).toLowerCase() === name)).filter(Boolean);
  const toneSet = new Set(tones);
  const grid = document.createElement('div');
  grid.className = 'grading-tone-grid';
  const renderedTones = appendGroups(grid, tones, 'h6');
  if (renderedTones) parent.append(grid);
  const otherGroups = groups.filter(group => !toneSet.has(group));
  const toneCount = renderedTones;
  const gradingControls = appendGradingControls(parent, otherGroups);
  const remainingGroups = otherGroups.filter(group => !['blending', 'balance'].includes(
    displayName(group?.name || group?.label).toLowerCase()
  ));
  return toneCount + gradingControls + appendGroups(parent, remainingGroups, 'h6');
}

function appendGradingControls(parent, groups) {
  const labels = { blending: 'Blending', balance: 'Balance' };
  const controls = groups.filter(group => labels[displayName(group?.name || group?.label).toLowerCase()]
    && Array.isArray(group.parameters)
    && group.parameters.some(parameter => parameter && hasParameterValue(parameter.value)));
  if (!controls.length) return 0;

  const container = document.createElement('div');
  container.className = 'grading-range-list';
  controls.forEach(group => {
    const key = displayName(group.name || group.label).toLowerCase();
    const row = document.createElement('section');
    row.className = 'grading-range-row';
    group.parameters.forEach(parameter => {
      if (!parameter || !hasParameterValue(parameter.value)) return;
      const item = document.createElement('div');
      item.className = 'grading-range-item';
      const header = document.createElement('div');
      header.className = 'grading-range-header';
      const label = document.createElement('span');
      label.className = 'grading-range-label';
      label.textContent = labels[key];
      const value = document.createElement('output');
      value.className = 'grading-range-value';
      value.textContent = `${formatMixValue(parameter.value)}${hasValue(parameter.unit) ? ` ${parameter.unit}` : ''}`;
      header.append(label, value);
      item.append(header);

      if (typeof parameter.value === 'number' && Number.isFinite(parameter.value)) {
        const min = Number.isFinite(parameter.min) ? parameter.min : Number.isFinite(parameter.range?.min) ? parameter.range.min : key === 'blending' ? 0 : -100;
        const max = Number.isFinite(parameter.max) ? parameter.max : Number.isFinite(parameter.range?.max) ? parameter.range.max : 100;
        if (max > min) {
          const slider = document.createElement('input');
          slider.type = 'range';
          slider.className = 'mix-slider grading-range-slider';
          slider.min = String(min);
          slider.max = String(max);
          slider.value = String(Math.min(max, Math.max(min, parameter.value)));
          slider.disabled = true;
          slider.tabIndex = -1;
          slider.setAttribute('aria-hidden', 'true');
          slider.style.setProperty('--mix-progress', `${((Number(slider.value) - min) / (max - min)) * 100}%`);
          slider.style.setProperty('--mix-gradient', 'linear-gradient(90deg, #555, #aaa)');
          item.append(slider);
        }
      }
      addDescription(item, parameter.description);
      row.append(item);
    });
    container.append(row);
  });
  parent.append(container);
  return controls.length;
}

const mixColors = {
  red: '#ef3340', orange: '#f58b2a', yellow: '#f5d900', green: '#72c64b',
  aqua: '#14c7cb', cyan: '#14c7cb', blue: '#4263b7', purple: '#8c20d8', magenta: '#e51acb'
};
const mixParameterLabels = { hue: 'Rona', saturation: 'Kejenuhan', luminance: 'Luminans' };

function formatMixValue(value) {
  if (typeof value !== 'number') return String(value);
  if (value > 0) return `+ ${value}`;
  if (value < 0) return `− ${Math.abs(value)}`;
  return '0';
}

function mixGradient(name, channelColor) {
  const key = name.trim().toLowerCase();
  if (key === 'hue') return 'linear-gradient(90deg, #54a846, #28b4b9, #4865bd, #a12cc8)';
  if (key === 'saturation') return `linear-gradient(90deg, #555, ${channelColor})`;
  if (key === 'luminance' || key === 'lightness') return 'linear-gradient(90deg, #111, #777, #eee)';
  return 'linear-gradient(90deg, #555, #eee)';
}

function appendMixControls(parent, groups) {
  const available = groups.filter(group => group && typeof group === 'object' && (
    (Array.isArray(group.parameters) && group.parameters.some(parameter => parameter
      && typeof parameter.name === 'string' && parameter.name.trim() && hasParameterValue(parameter.value))
    ) || group.description || group.targetArea
  ));
  if (!available.length) return 0;

  const picker = document.createElement('fieldset');
  picker.className = 'mix-color-picker';
  const legend = document.createElement('legend');
  legend.className = 'visually-hidden';
  legend.textContent = 'Pilih warna';
  const options = document.createElement('div');
  options.className = 'mix-color-options';
  picker.append(legend, options);

  const selected = document.createElement('section');
  selected.className = 'mix-color-settings';
  selected.setAttribute('aria-live', 'polite');
  const selectedHeading = document.createElement('h6');
  selectedHeading.className = 'mix-selected-color';
  selected.append(selectedHeading);

  const buttons = [];
  function showGroup(index) {
    const group = available[index];
    buttons.forEach((button, buttonIndex) => button.setAttribute('aria-pressed', String(buttonIndex === index)));
    selectedHeading.textContent = displayName(group.name || group.label, 'Color');
    selected.querySelectorAll('.setting-context, .setting-description, .mix-parameters').forEach(element => element.remove());
    appendContext(selected, group);
    addDescription(selected, group.description);

    const list = document.createElement('div');
    list.className = 'mix-parameters';
    (Array.isArray(group.parameters) ? group.parameters : []).forEach(parameter => {
      if (!parameter || typeof parameter.name !== 'string' || !parameter.name.trim() || !hasParameterValue(parameter.value)) return;
      const row = document.createElement('div');
      row.className = 'mix-parameter';
      const header = document.createElement('div');
      header.className = 'mix-parameter-header';
      const label = document.createElement('span');
      label.className = 'mix-parameter-name';
      label.textContent = mixParameterLabels[parameter.name.toLowerCase()] || parameter.name;
      const value = document.createElement('output');
      value.className = 'mix-parameter-value';
      value.textContent = `${formatMixValue(parameter.value)}${hasValue(parameter.unit) ? ` ${parameter.unit}` : ''}`;
      header.append(label, value);
      row.append(header);

      if (typeof parameter.value === 'number' && Number.isFinite(parameter.value)) {
        const min = Number.isFinite(parameter.min) ? parameter.min : Number.isFinite(parameter.range?.min) ? parameter.range.min : -100;
        const max = Number.isFinite(parameter.max) ? parameter.max : Number.isFinite(parameter.range?.max) ? parameter.range.max : 100;
        if (max > min) {
          const slider = document.createElement('input');
          slider.type = 'range';
          slider.className = `mix-slider mix-slider-${parameter.name.toLowerCase()}`;
          slider.min = String(min);
          slider.max = String(max);
          slider.value = String(Math.min(max, Math.max(min, parameter.value)));
          slider.disabled = true;
          slider.tabIndex = -1;
          slider.setAttribute('aria-hidden', 'true');
          const ratio = ((Number(slider.value) - min) / (max - min)) * 100;
          slider.style.setProperty('--mix-progress', `${ratio}%`);
          slider.style.setProperty('--mix-gradient', mixGradient(parameter.name, mixColors[String(group.name || '').toLowerCase()] || '#aaa'));
          row.append(slider);
        }
      }
      list.append(row);
    });
    selected.append(list);
  }

  available.forEach((group, index) => {
    const name = displayName(group.name || group.label, `Color ${index + 1}`);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'mix-color-button';
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', 'false');
    const color = colorDetails(group).color;
    const indicator = typeof color === 'string' && typeof CSS !== 'undefined' && CSS.supports('color', color)
      ? color : mixColors[name.toLowerCase()] || '#aaa';
    button.style.setProperty('--mix-color', indicator);
    button.addEventListener('click', () => showGroup(index));
    buttons.push(button);
    options.append(button);
  });
  parent.append(picker, selected);
  showGroup(0);
  return available.length;
}

function renderSettings(container, settings = [], photoId = '') {
  container.replaceChildren();
  const entries = Array.isArray(settings) ? settings
    : Array.isArray(settings?.sections) ? settings.sections
      : [];
  if (!entries.length) return false;

  const sections = new Map();
  const ensureSection = (name, source = {}) => {
    if (!sections.has(name)) {
      const section = { name, source, parameters: [], groups: [], subsections: new Map() };
      sections.set(name, section);
    }
    return sections.get(name);
  };
  const ensureSubsection = (section, name, source = {}) => {
    if (!section.subsections.has(name)) {
      section.subsections.set(name, { name, source, parameters: [], groups: [] });
    }
    return section.subsections.get(name);
  };
  const appendScopeData = (scope, source, namedParametersAsGroup = false) => {
    if (!source || typeof source !== 'object') return;
    if (Array.isArray(source.parameters)) {
      if (namedParametersAsGroup && typeof source.name === 'string' && source.name.trim()) {
        scope.groups.push({
          ...source,
          name: source.name,
          parameters: source.parameters
        });
      } else {
        scope.parameters.push(...source.parameters);
      }
    }
    if (Array.isArray(source.groups)) scope.groups.push(...source.groups);
    if (typeof source.name === 'string' && hasParameterValue(source.value)) scope.parameters.push(source);
  };

  entries.forEach(entry => {
    if (!entry || typeof entry !== 'object') return;
    const sectionSource = typeof entry.name === 'string' && hasParameterValue(entry.value) ? {} : entry;
    const section = ensureSection(displayName(entry.section, 'Adjustments'), sectionSource);
    if (!section.source.description && entry.description && !hasParameterValue(entry.value)) section.source = entry;
    if (Array.isArray(entry.subsections)) {
      entry.subsections.forEach(subsection => {
        if (!subsection || typeof subsection !== 'object') return;
        const name = displayName(subsection, 'Adjustments');
        const scope = ensureSubsection(section, name, subsection);
        appendScopeData(scope, subsection);
      });
    }
    if (hasValue(entry.subsection)) {
      const subsectionSource = typeof entry.subsection === 'object' ? entry.subsection : entry;
      const subsectionName = displayName(entry.subsection, 'Adjustments');
      const scope = ensureSubsection(section, subsectionName, subsectionSource);
      appendScopeData(scope, subsectionSource, subsectionSource === entry);
      if (subsectionSource !== entry) appendScopeData(scope, entry, true);
    } else {
      appendScopeData(section, entry, true);
    }
  });

  const renderedSections = [];
  sections.forEach(sectionData => {
    const section = document.createElement('section');
    const subsectionNames = [...sectionData.subsections.keys()];
    const hasMix = subsectionNames.some(name => /mix|hsl/i.test(name));
    const hasGrading = subsectionNames.some(name => /grading/i.test(name));
    section.className = `settings-section${hasMix && hasGrading ? ' settings-section-color-tools' : ''}`;
    const heading = document.createElement('h4');
    heading.className = 'settings-section-title';
    heading.textContent = sectionData.name;
    section.append(heading);
    appendContext(section, sectionData.source);
    addDescription(section, sectionData.source.description);
    let contentCount = appendParameters(section, sectionData.parameters);
    if (photoId === 'photo-005' && sectionData.name.toLowerCase() === 'selective') {
      const areas = document.createElement('div');
      areas.className = 'selective-area-grid';
      const areaCount = appendGroups(areas, sectionData.groups, 'h5');
      if (areaCount) section.append(areas);
      contentCount += areaCount;
    } else {
      contentCount += appendGroups(section, sectionData.groups, 'h5');
    }

    sectionData.subsections.forEach(subsectionData => {
      const subsection = document.createElement('section');
      const isMix = /mix|hsl/i.test(subsectionData.name);
      const isGrading = /grading/i.test(subsectionData.name);
      subsection.className = `setting-subsection${isMix ? ' color-mix-subsection' : ''}${isGrading ? ' color-grading-subsection' : ''}`;
      const subheading = document.createElement('h5');
      subheading.className = 'setting-subsection-title';
      subheading.textContent = subsectionData.name;
      subsection.append(subheading);
      appendContext(subsection, subsectionData.source);
      addDescription(subsection, subsectionData.source.description);
      let subsectionCount = appendParameters(subsection, subsectionData.parameters);
      subsectionCount += isMix
        ? appendMixControls(subsection, subsectionData.groups)
        : isGrading
          ? appendGradingGroups(subsection, subsectionData.groups)
          : appendGroups(subsection, subsectionData.groups, 'h6');
      if (subsectionCount || subsectionData.source.description) {
        section.append(subsection);
        contentCount += subsectionCount + 1;
      }
    });
    if (contentCount || sectionData.source.description) {
      renderedSections.push({ name: sectionData.name.toLowerCase(), element: section });
    }
  });
  const detailSectionNames = photoId === 'photo-005'
    ? new Set(['tune image', 'white balance', 'details'])
    : new Set(['light', 'lights', 'detail', 'effects']);
  const detailSections = document.createElement('div');
  detailSections.className = `settings-section-trio${photoId === 'photo-005' ? ' photo-005-settings-trio' : ''}`;
  let insertedDetailSections = false;
  renderedSections.forEach(({ name, element }) => {
    if (detailSectionNames.has(name)) {
      if (!insertedDetailSections) {
        container.append(detailSections);
        insertedDetailSections = true;
      }
      detailSections.append(element);
    } else {
      container.append(element);
    }
  });
  return container.childElementCount > 0;
}

function imagePath(path) {
  if (!path) return '';
  try {
    const url = new URL(path, document.baseURI);
    return url.origin === location.origin && ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function initPhotoDetail({ photos, dialog, elements }) {
  let currentIndex = 0;
  let currentPhotos = photos;
  let requestSequence = 0;
  const compare = initComparison(elements);

  function updateNavigation() {
    elements.position.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(currentPhotos.length).padStart(2, '0')}`;
    elements.previous.disabled = currentPhotos.length < 2;
    elements.next.disabled = currentPhotos.length < 2;
  }

  async function open(photo, index, navigationPhotos = photos) {
    currentIndex = index;
    currentPhotos = navigationPhotos;
    const requestId = ++requestSequence;
    const { title, description, category, location, dateTaken, images = {} } = photo;
    const tags = Array.isArray(photo.tags) ? photo.tags : [];
    const editing = photo.editing && typeof photo.editing === 'object' ? photo.editing : {};
    const isEdited = photo.editStatus === 'edited';
    setText(elements.title, title);
    setText(elements.description, description);
    setText(elements.category, typeof category === 'string' ? category.toUpperCase() : '');
    setText(elements.statusBadge, isEdited ? 'Edited Photograph' : 'Original Photograph');
    setText(elements.location, location);
    setText(elements.date, dateTaken ? `Captured ${dateTaken}` : '');
    elements.tags.replaceChildren();
    tags.forEach(tag => {
      const item = document.createElement('li');
      item.textContent = tag;
      elements.tags.append(item);
    });

    elements.original.removeAttribute('src');
    elements.edited.removeAttribute('src');
    elements.original.alt = `${title} — original photograph`;
    elements.edited.alt = `${title} — edited photograph`;
    elements.singleImage.removeAttribute('src');
    elements.singleImage.alt = photo.alt || title;
    elements.singleCaption.textContent = isEdited ? '' : `${title} · Original photograph`;
    compare.reset();
    const originalPath = imagePath(images.original);
    const editedPath = isEdited ? imagePath(images.edited) : '';
    elements.originalViewer.hidden = isEdited;
    elements.editingViewer.hidden = !isEdited;
    elements.viewerHint.hidden = !isEdited;
    elements.editingCard.hidden = !isEdited;
    elements.photoNotesCard.hidden = photo.editStatus !== 'original_with_notes' || !photo.notes;
    setText(elements.photoNotes, photo.notes);
    elements.fullscreen.hidden = !isEdited;
    elements.edited.onerror = () => { elements.status.textContent = 'The edited image could not be loaded. Check its path in photos.json.'; };
    elements.original.onerror = () => { elements.status.textContent = 'The original image could not be loaded. The comparison is unavailable.'; };
    elements.singleImage.onerror = () => { elements.status.textContent = 'The original image could not be loaded. Check its path in photos.json.'; };
    if (isEdited) {
      if (editedPath) elements.edited.src = editedPath;
      if (originalPath) elements.original.src = originalPath;
    } else if (originalPath) {
      elements.singleImage.src = originalPath;
    }

    setText(elements.software, editing.software);
    setText(elements.editDate, editing.editedAt ? `Edited ${editing.editedAt}` : '');
    setText(elements.profile, editing.profile);
    setText(elements.summary, editing.summary);
    setText(elements.notes, editing.notes);
    const hasRenderedSettings = renderSettings(elements.settings, editing.settings, photo.id);
    const hasEditingInfo = Boolean(editing.software || editing.editedAt || editing.profile
      || editing.summary || editing.notes || hasRenderedSettings);
    elements.editingEmpty.hidden = hasEditingInfo;
    elements.status.textContent = (!originalPath || (isEdited && !editedPath))
      ? 'Image paths must be valid, same-origin files. Check this entry in photos.json.'
      : '';
    updateNavigation();
    if (!dialog.open) dialog.showModal();

    const exif = await readOriginalExif(originalPath);
    if (requestId !== requestSequence || !dialog.open) return;
    const metadata = getCaptureMetadata(photo, exif.values);
    elements.metadata.replaceChildren();
    metadata.forEach(item => addMetadataRow(elements.metadata, item));
    elements.metadataSource.textContent = exif.available
      ? 'Values marked Manual come from the journal; other available values come from EXIF.'
      : exif.reason || 'No EXIF metadata was found. Manual values are shown where available.';
  }

  function move(direction) {
    if (currentPhotos.length < 2) return;
    const nextIndex = (currentIndex + direction + currentPhotos.length) % currentPhotos.length;
    open(currentPhotos[nextIndex], nextIndex, currentPhotos);
  }

  elements.previous.addEventListener('click', () => move(-1));
  elements.next.addEventListener('click', () => move(1));
  elements.close.addEventListener('click', () => dialog.close());
  elements.fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await elements.frame.requestFullscreen();
    } catch {
      elements.status.textContent = 'Fullscreen is unavailable in this browser.';
    }
  });
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const insideDialog = event.clientY >= rect.top && event.clientY <= rect.bottom
        && event.clientX >= rect.left && event.clientX <= rect.right;
      if (!insideDialog) dialog.close();
    });
  }
  dialog.addEventListener('close', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  });
  dialog.addEventListener('keydown', event => {
    if (event.target === elements.range) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
  });

  return open;
}
