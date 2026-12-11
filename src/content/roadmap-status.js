const registry = new Map([
  ['done', {label: 'Done', group: 'complete', tone: 'green'}],
  ['in progress', {label: 'In Progress', group: 'active', tone: 'yellow'}],
  ['review', {label: 'Review', group: 'active', tone: 'cyan'}],
  ['qa pending', {label: 'QA Pending', group: 'active', tone: 'amber'}],
  ['qa denied', {label: 'QA Denied', group: 'exceptional', tone: 'red'}],
  ['planned', {label: 'Planned', group: 'future', tone: 'blue'}],
  ['backlog', {label: 'Backlog', group: 'future', tone: 'gray'}],
  ['plugin', {label: 'Plugin', group: 'exceptional', tone: 'purple'}],
  ['blocked', {label: 'Blocked', group: 'exceptional', tone: 'red'}],
  ['deferred', {label: 'Deferred', group: 'exceptional', tone: 'warm-gray'}],
]);

export const knownStatuses = Array.from(registry.values(), ({label}) => label);

export function statusPresentation(label) {
  return registry.get(label.toLowerCase()) ?? {group: 'unclassified', tone: 'gray'};
}

export function statusTotals(statuses) {
  const counts = {complete: 0, active: 0, future: 0, exceptional: 0, unclassified: 0};
  for (const {label, count} of statuses) {
    counts[statusPresentation(label).group] += count;
  }
  return counts;
}
