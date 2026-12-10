import {roadmapSnapshotPath} from '../../../config/roadmap.js';
import {readRoadmapSnapshot} from '../../../tooling/commands/roadmap.js';
import {roadmapMarkdown} from '../../../tooling/lib/roadmap/workbook.js';

export function GET() {
  const snapshot = readRoadmapSnapshot(roadmapSnapshotPath);
  if (!snapshot) {throw new Error('No validated engineering roadmap.');}
  return new Response(roadmapMarkdown(snapshot), {
    headers: {'Content-Type': 'text/markdown; charset=utf-8'},
  });
}
