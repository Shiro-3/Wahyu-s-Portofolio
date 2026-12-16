# Photography Journal

This static page is served from `/photography/` and linked from the main portfolio navigation. It uses HTML, CSS, native browser APIs, JSON, and small ES modules. No build step, database, or backend is required.

## Add or update a photograph

1. Put the camera original in `assets/images/original/`. Keep original files private until you have checked them for sensitive GPS and other EXIF data.
2. Add a small WebP or AVIF thumbnail in `assets/images/thumbnails/`. For edited photos, add an optimized WebP or AVIF display copy in `assets/images/edited/`. Optional `thumbnail2x` paths can provide a high-density rendition.
3. Add an entry to `data/photos.json`. Every entry needs a unique `id`, `title`, a valid `editStatus`, and an original image path. Only `editStatus: "edited"` requires an edited image. Paths must resolve to this site.
4. Enter only known facts. Use `null` or omit unavailable values; null settings are not rendered as zero. Manual camera values take precedence over EXIF. GPS fields are never read or displayed.

### Original photo

```json
{
  "id": "unique-photo-id",
  "title": "Photograph title",
  "editStatus": "original",
  "description": "Describe the photograph.",
  "category": "Landscape",
  "images": {
    "original": "assets/images/original/photo.jpg",
    "thumbnail": "assets/images/thumbnails/photo.webp"
  },
  "camera": { "device": null, "model": null, "iso": null },
  "editing": null
}
```

### Original with notes

Use this status when the original is intentionally kept without editing and you have a note about it. `notes` may be omitted when there is nothing to add.

```json
{
  "id": "another-unique-id",
  "title": "Photograph title",
  "editStatus": "original_with_notes",
  "description": "Describe the photograph.",
  "notes": "Add a factual note about why it is shown without edits.",
  "images": { "original": "assets/images/original/photo.jpg" },
  "editing": null
}
```

### Edited photo

```json
{
  "id": "a-third-unique-id",
  "title": "Photograph title",
  "editStatus": "edited",
  "description": "Describe the photograph.",
  "images": {
    "original": "assets/images/original/photo.jpg",
    "edited": "assets/images/edited/photo.webp",
    "thumbnail": "assets/images/thumbnails/photo.webp"
  },
  "editing": {
    "software": "Name the software actually used",
    "editedAt": null,
    "profile": null,
    "summary": null,
    "notes": null,
    "settings": [
      {
        "section": "Color",
        "description": "Color adjustments.",
        "subsections": [
          {
            "name": "Mix / HSL",
            "groups": [
              {
                "name": "Blue",
                "colorIndicator": "#3b82c4",
                "targetArea": "Cool sky tones",
                "description": "Adjusted the blue range.",
                "parameters": [
                  { "name": "Hue", "value": -8 },
                  { "name": "Saturation", "value": 0 },
                  { "name": "Luminance", "value": 18 }
                ]
              }
            ]
          },
          {
            "name": "Grading",
            "groups": [
              {
                "name": "Shadows",
                "colorIndicator": { "color": "#263b62", "label": "Cool blue" },
                "parameters": [
                  { "name": "Hue", "value": 215 },
                  { "name": "Saturation", "value": 7, "unit": "%" }
                ]
              }
            ]
          }
        ]
      },
      {
        "section": "Light",
        "subsections": [
          {
            "name": "Basic",
            "groups": [
              {
                "name": "Tone",
                "parameters": [
                  { "name": "Exposure", "value": 0.15, "unit": "EV" },
                  { "name": "Highlights", "value": -35 },
                  { "name": "Shadows", "value": 38 }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
}
```

The renderer also accepts a flat `settings` array for simpler adjustments. Nested values are emitted dynamically as section → subsection → group → parameter; each level may carry a description, while groups and parameters may include color indicators and target areas. Parameters may be strings or numbers, including zero; `null`, missing, and empty values are omitted. Lightroom and Snapseed can use their own section, subsection, and group names with the same renderer—for example, `Color → Mix / HSL` or `Tune Image → White Balance`.

For a named Lightroom subgroup such as Noise Reduction or Vignette, an entry may use `section`, `name`, and `parameters` together. The renderer displays that `name` as a group heading and renders only the supplied parameters. Entries without a `name` can keep their parameters directly under the section, so sections may use different structures and contain only the controls recorded for that photo.

`editing` may be `null` if no editing details were recorded. In that case the page still displays the edited image and before/after control, and labels the editing details as undocumented. For original statuses, editing fields are hidden. A category can be any descriptive string; category filters are generated from the data, separately from the Original/Edited status filter.

## Current collection

The `Golden Hour` entry in `data/photos.json` is an original-only photograph. It has no edited image or editing data. Its thumbnail is a WebP rendition; EXIF is read from the original only when its details are opened.

Open the page through a local static server while developing (for example, VS Code Live Server); browsers block `fetch()` from `file://`. On static hosting, direct `/photography/` access works when the host serves `photography/index.html` for that directory. EXIF uses the original same-origin image and loads Exifr only when a detail view opens. Unsupported formats, missing metadata, and library/network failures fall back to manual JSON values.
