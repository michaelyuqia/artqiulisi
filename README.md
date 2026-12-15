# artqiulisi
Bilingual studio site for Qiuli Si, with a permanent work archive and an exhibition at Baker House.

## Build and preview

Run `npm ci` and `npm run build` with Node 22 or newer. Vercel serves the static files in `dist/`. For a local preview, run `python3 -m http.server 3000 --directory dist` and open http://localhost:3000.

## Homepage and editorial direction

Use Christie’s homepage as a reference for the pace and interaction of the opening section. Pair large, credited artwork or exhibition media with a concise bilingual introduction and a clear next step. Keep the studio’s own typography and colors. The opening showcase supports both stills and silent video, with manual navigation, pause, and a reduced-motion default. Journal & Press cards should open complete articles on the studio site, with the original publications credited at the end.

## Work records and QR codes

The checked-in catalogue lives in `src/catalogue.mjs`. Its `qs-c-*` IDs are sourced reference records. The five `qs-w-0001` through `qs-w-0005` IDs reserve exhibition records for the incoming photos and descriptions. For each confirmed work, set its title or intentional title status, series association, image/alt text, facts and description. Set `draft: false` only when the record is approved. If an exhibition work already exists in the catalogue, use that existing record in the exhibition checklist and map its short QR path before printing to avoid a duplicate record.

Set `SITE_URL` to the permanent HTTPS site origin before generating physical labels. Builds emit `/qr/<work-id>.svg`. These encode `/w/<work-id>/`, which opens the dedicated work page. The preset host is the current Vercel domain. Test the final QR on phones before printing.

## Supabase editing path

Apply the versioned migration on the intended project. Use the Table Editor to add approved catalogue entries. The JSON content must only contain fields intended for publication. Add both `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to Vercel to load published entries at build time. Run a deployment after editing or publishing. The site builds from the checked-in reference catalogue if neither setting is configured. A malformed or unreachable database configuration stops the build. Keep privileged keys and internal documents out of the catalogue.

Supported entry kinds are `series`, `work`, `exhibition`, and `edition`. Match the object fields in `src/catalogue.mjs`; localized strings use `{"en":"English","zh":"中文"}`. To publish a reserved work with the existing exhibition relationship, use the reserved ID as its slug. Add `seriesId` for series membership. Editions can link to an original with `workId` or to a series with `seriesId`. Exhibition contact email is optional and supplied by the team. Payments and edition inventory are a later release.

## Series, works and derivatives (content model)

The site has three levels of record. Everything is bilingual (`en` / `zh`).

| Level | File | ID pattern | Page | QR |
|---|---|---|---|---|
| **Series** (a theme containing many works) | `content/series.json` | readable slug, e.g. `wind-and-snow` | `/series/<id>/` | — |
| **Work** (an original) | `content/works.json` | `qs-w-0006`, `qs-w-0007`… (existing `qs-c-001…026` catalogue records and `qs-w-0001…0005` Baker House slots stay in `src/catalogue.mjs`) | `/works/<id>/` | `/w/<id>/` → `/qr/<id>.svg` |
| **Derivative / edition** (flat ceramic, porcelain… made from an original) | `content/derivatives.json` | `qs-d-0001`… | `/editions/<id>/` | `/w/<id>/` → `/qr/<id>.svg` |

* A series has an ordered `workIds` list (it may include the existing `qs-c-*` works). A work knows its series via `seriesId`; the work page shows “Part of series …”.
* A derivative has a required `parentId` (its original), a `type` (`flat-ceramic`, `porcelain`, `other`), `editionSize` (a whole number or `"open"`), `editionNumbers`, `material`, `size`, `year` and a `priceStatus`: `on-request`, `exhibition-only`, `priced-later` or `priced` (+ `priceUsd`, only then). A derivative inherits the original's series unless it sets its own `seriesId`. Its page links back to the original, and the original's page lists its derivatives.
* `status: "draft"` keeps a record off the public site; only `"published"` records appear. IDs are permanent: never rename or reuse an ID once a QR code has been printed.
* Never put guesses in these files. Leave unknown fields blank; the site shows “available on request”. Sample content for previews lives in `tests/fixtures/sample-content/` and is never built into the live site (`CONTENT_DIR=tests/fixtures/sample-content npm run build`).

### Structured intake (spreadsheet)

1. Send `content-intake/qiuli-si-content-intake.xlsx` (sheets: README, Series, Works, Derivatives; dropdowns for status, medium, type, price status; row 3 is a grey SAMPLE example that is ignored). CSV equivalents are in `content-intake/csv/`, JSON schemas in `content-intake/schema/`.
2. When it comes back filled: `python3 scripts/intake.py import filled.xlsx --dry-run` checks it without changing anything; without `--dry-run` it replaces `content/*.json` and validates (required fields, unique IDs, parent exists, series exist, enums, edition size, price rules). `npm run validate` re-runs the checks; `npm run build` also refuses to build invalid content.
3. Regenerate the blank template at any time with `python3 scripts/intake.py template`.

### Unstructured intake (folders)

One folder per record, named by its ID:

```
content/works/qs-w-0006/
  images/        01-front.jpg, 02-detail.jpg …   first file = cover, the rest = gallery thumbnails (originals stay local, see below)
  essay.md       English essay (one paragraph for works; series statements can use blank-line paragraphs)
  essay.zh.md    中文介绍
  press/         articles, PDFs, links, correspondence — private archive, NOT published
  notes.md       private working notes — NOT published
content/derivatives/qs-d-0001/   same layout (photos of the actual piece)
content/series/<series-id>/      same layout (cover image + statement)
```

`python3 scripts/intake.py folders` reads these folders into the matching records (essays only fill blank description/statement fields; images are converted to WebP in `public/artworks/` with responsive variants). The record itself must already exist (import the sheet first). Copy `content/<kind>/_TEMPLATE/` to start a new folder. `notes.md`, `press/` and the original `images/` are git-ignored on purpose because this repository is public; keep them in the shared drive. Folders whose ID is not in the sheet are reported and skipped.

## Engineering milestones

[Architecture and build tracker](docs/progress.md)
