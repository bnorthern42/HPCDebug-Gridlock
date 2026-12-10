import fs from 'node:fs';

import {roadmapWorkbookId} from '../../config/roadmap.js';
import {createOutputWriter} from '../../tooling/lib/filesystem/output-writer.js';

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), 'utf8');
const normalizer = read('normalization.js').replace(/^export /gm, '');
const writer = createOutputWriter({sourceRoot: 'config'});
const output = '.work/generated/roadmap-apps-script';
writer.writeText(`${output}/Code.gs`,
    `const workbookId = ${JSON.stringify(roadmapWorkbookId)};\n\n` +
    normalizer + '\n' + read('Code.gs'));
writer.writeText(`${output}/appsscript.json`, read('appsscript.json'));
console.log(`Apps Script deployment files written to ${output}.`);
