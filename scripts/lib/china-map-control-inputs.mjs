import fs from 'node:fs';

// The checked-in base map. The SQLite runtime holds identical base records; overlays are bundled.
const json = name => JSON.parse(fs.readFileSync(new URL('../../data/' + name + '.json', import.meta.url), 'utf8'));

export function chinaMapControlDatasets() {
  return [
    {
      id: '190-280', startYear: 184, endYear: 279,
      blocks: json('china-admin-blocks-190-280').blocks.concat(json('china-commandery-supplemental-blocks').blocks),
      records: json('china-block-control-timeline-190-280').records,
    },
    {
      id: '280-317', startYear: 280, endYear: 317,
      blocks: json('china-admin-blocks-280-317').blocks,
      records: json('china-block-control-timeline-280-317').records,
    },
  ];
}
export const compiledMapControlUrl = new URL('../../data/generated/china-map-control-annual.v1.json', import.meta.url);
