import path from 'node:path';

import {strFromU8, unzipSync} from 'fflate';
import {Parser} from 'saxen';

function parseXml(file, onOpen, onText = () => {}, onClose = () => {}) {
  if (!file) {return;}
  const parser = new Parser();
  parser.on('openTag', (name, attributes) => onOpen(name.split(':').at(-1), attributes()));
  parser.on('text', (value, decode) => onText(decode(value)));
  parser.on('closeTag', (name) => onClose(name.split(':').at(-1)));
  parser.parse(strFromU8(file));
}

/** Read inline list validations that cover the status column of public tables. */
export function configuredStatuses(bytes, sheets, domains) {
  const files = unzipSync(bytes, {
    filter: ({name, originalSize}) =>
      /^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/
          .test(name) && originalSize <= 512 * 1024,
  });
  const targets = new Map();
  const tabs = new Map();
  parseXml(files['xl/_rels/workbook.xml.rels'], (tag, attributes) => {
    if (tag === 'Relationship' && attributes.Type?.endsWith('/worksheet')) {
      const target = attributes.Target;
      targets.set(attributes.Id, target.startsWith('/') ?
        target.slice(1) : path.posix.join('xl', target));
    }
  });
  parseXml(files['xl/workbook.xml'], (tag, attributes) => {
    if (tag === 'sheet') {tabs.set(attributes.name, targets.get(attributes['r:id']));}
  });

  const options = new Set();
  const publicSheets = new Set(domains.map(({sheet}) => sheet));
  for (const {sheet, data} of sheets) {
    if (!publicSheets.has(sheet)) {continue;}
    const row = data.findIndex((cells) => cells.some((cell) =>
      typeof cell === 'string' && cell.trim().toLowerCase() === 'feature / item name'));
    const column = data[row]?.findIndex((cell) =>
      typeof cell === 'string' && cell.trim().toLowerCase() === 'status');
    if (column === undefined || column < 0) {continue;}

    let applies = false;
    let formula = null;
    parseXml(files[tabs.get(sheet)], (tag, attributes) => {
      if (tag === 'dataValidation') {
        applies = attributes.type === 'list' && attributes.sqref?.split(/\s+/).some((range) => {
          const match = /^\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(range);
          if (!match) {return false;}
          const [, first, start, last = first, end = start] = match;
          const number = (letters) => Array.from(letters).reduce(
              (index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0);
          return number(first) <= column + 1 && number(last) >= column + 1 &&
              Number(end) > row + 1;
        });
      } else if (tag === 'formula1' && applies) {
        formula = '';
      }
    }, (value) => {
      if (formula !== null) {formula += value;}
    }, (tag) => {
      if (tag === 'formula1' && formula !== null) {
        if (/^"[^"]*"$/.test(formula)) {
          for (const option of formula.slice(1, -1).split(',')) {
            const label = option.trim();
            if (label && !/\p{Cc}/u.test(label)) {options.add(label);}
          }
        }
        formula = null;
      }
      if (tag === 'dataValidation') {applies = false;}
    });
  }
  return [...options];
}
