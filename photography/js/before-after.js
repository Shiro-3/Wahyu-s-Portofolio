export function initComparison(elements) {
  const { frame, originalWrap, divider, range, original, edited } = elements;

  function update(value) {
    const percent = Math.min(100, Math.max(0, Number(value)));
    frame.style.setProperty('--compare-position', `${percent}%`);
    originalWrap.style.clipPath = `inset(0 ${100 - percent}% 0 0)`;
    divider.style.left = `${percent}%`;
  }

  function syncAspect() {
    if (edited.naturalWidth && edited.naturalHeight) {
      frame.style.aspectRatio = `${edited.naturalWidth} / ${edited.naturalHeight}`;
    }
  }

  edited.addEventListener('load', syncAspect);
  original.addEventListener('load', syncAspect);
  range.addEventListener('input', () => update(range.value));

  return {
    reset() {
      range.value = '50';
      update(50);
      frame.style.aspectRatio = '4 / 3';
      syncAspect();
    }
  };
}
