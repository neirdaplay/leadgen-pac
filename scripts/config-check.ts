// Liste les champs de la CONFIG encore vides (src/config/site.ts).
import { manques } from '../src/lib/config.ts';

const list = manques();
if (list.length === 0) {
  console.log('✅ CONFIG complète.');
} else {
  console.log(`⚠ ${list.length} champ(s) à compléter dans src/config/site.ts :\n`);
  for (const m of list) console.log(`  ${m.legal ? '[LÉGAL] ' : '        '}${m.champ}`);
}
