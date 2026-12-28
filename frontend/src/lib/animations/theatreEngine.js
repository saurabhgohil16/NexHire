import { getProject } from '@theatre/core';
import { prefersReducedMotion } from './tokens';

let studioInitialized = false;
const projectCache = new Map();

/**
 * Lazily initializes @theatre/studio strictly in development mode.
 * Vite dead-code eliminates this dynamic import from production builds so
 * Studio is never shipped to end users.
 */
export async function initTheatreStudioDev() {
  if (!import.meta.env.DEV || studioInitialized || prefersReducedMotion()) {
    return null;
  }
  const mod = await import('@theatre/studio');
  const studio = mod.default;
  studio.initialize();
  studioInitialized = true;
  return studio;
}

/**
 * Returns a cached Theatre.js project instance using optional exported JSON state
 * for deterministic, timeline-controlled playback in production.
 */
export function getTheatreProject(name = 'NexHire', config = undefined) {
  const key = name;
  if (projectCache.has(key)) return projectCache.get(key);
  const project = config ? getProject(name, config) : getProject(name);
  projectCache.set(key, project);
  return project;
}
