// Builds events/index.json: the shared group photos of 에코디교회 and
// 에코디선교회 events (events/<id>/event.json → groupPhotos). The bulletin
// editors read it to recommend group photos taken in the month before a
// Sunday. Run: node scripts/build-photo-index.mjs  (CI checks it is current).
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../events/', import.meta.url));

export function buildIndex() {
  const photos = [];
  for (const id of readdirSync(root).sort()) {
    const file = root + id + '/event.json';
    if (!existsSync(file)) continue;
    const e = JSON.parse(readFileSync(file, 'utf8'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) continue;
    const org = e.org === 'mission' ? 'mission' : 'church';
    for (const name of Array.isArray(e.groupPhotos) ? e.groupPhotos : []) {
      if (!/^[\w-]+\.(webp|jpe?g|png)$/.test(name) || !existsSync(root + id + '/' + name)) throw new Error(`missing group photo ${id}/${name}`);
      photos.push({
        src: `/ekodichurch/events/${id}/${name}`,
        date: e.date,
        org,
        title: e.title || '',
        caption: e.caption || '',
        event: id,
      });
    }
  }
  photos.sort((a, b) => b.date.localeCompare(a.date) || a.src.localeCompare(b.src));
  return { schema: 'ekodi.church.group-photos.v1', photos };
}

export const serialize = index => JSON.stringify(index, null, 2) + '\n';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(root + 'index.json', serialize(buildIndex()));
  console.log('events/index.json updated');
}
