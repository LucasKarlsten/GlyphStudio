import { validateProject } from '../engine/project.mjs';
import { migrateProject } from '../engine/timeline.mjs';
import { createTimelineDemo } from './timeline-demo.mjs';

export function prepareStartupProject(raw) {
  validateProject(raw);
  return validateProject(migrateProject(structuredClone(raw)));
}

export async function loadStartupProject(fetchProject=globalThis.fetch) {
  try {
    const response=await fetchProject(new URL('./startup-project.json',import.meta.url));
    if(!response.ok)throw Error('Startup project unavailable');
    return prepareStartupProject(await response.json());
  } catch {
    // A missing or malformed fixture must not prevent the editor from opening.
    return createTimelineDemo();
  }
}
