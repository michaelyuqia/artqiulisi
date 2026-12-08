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
