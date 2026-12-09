// npm run validate — checks content/*.json (or $CONTENT_DIR) without building the site.
import { validateContent, rawSeries, rawWorks, rawDerivatives } from '../src/content.mjs';
import { series, works, exhibitionWorks } from '../src/catalogue.mjs';
const errors = validateContent({ legacy: {
  seriesIds: series.map(s => s.id), workIds: [...works, ...exhibitionWorks].map(w => w.id),
} });
if (errors.length) { console.error('Content problems:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log('Content OK: ' + rawSeries.length + ' series, ' + rawWorks.length + ' works, ' + rawDerivatives.length + ' derivatives.');
