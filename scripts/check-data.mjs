#!/usr/bin/env node
/**
 * Integrity checks for the portfolio catalogue.
 * Run with: pnpm run check:data
 */
import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = async (relative) =>
  JSON.parse(await readFile(path.join(root, relative), 'utf8'));

const repos = await readJson('src/data/repos.json');
const projects = await readJson('src/data/projects.json');
const categories = ['ai', 'robotics', 'apps', 'hardware', 'tools', 'games', 'systems', 'writing', 'open-source'];
const statuses = ['active', 'experiment', 'deprecated', 'concept', 'research', 'fork'];
const errors = [];
const fail = (message) => errors.push(message);

if (repos.length !== 31) fail(`Expected 31 repositories, found ${repos.length}`);
if (projects.length !== 93) fail(`Expected 93 projects, found ${projects.length}`);

const repoNames = new Set(repos.map((repo) => repo.name));
if (repoNames.size !== repos.length) fail('Repository names are not unique');

const ids = new Set();
const featured = new Set();
const counts = new Map(repos.map((repo) => [repo.name, 0]));

for (const project of projects) {
  const where = `project "${project.id}"`;
  if (!project.id || ids.has(project.id)) fail(`${where}: missing or duplicate id`);
  ids.add(project.id);
  if (!repoNames.has(project.repo)) fail(`${where}: unknown repository ${project.repo}`);
  if (!categories.includes(project.category)) fail(`${where}: invalid category ${project.category}`);
  if (!statuses.includes(project.status)) fail(`${where}: invalid status ${project.status}`);
  if (!['original', 'fork'].includes(project.origin)) fail(`${where}: invalid origin`);
  if (!project.title || !project.tags?.length) fail(`${where}: missing title or tags`);
  for (const locale of ['en', 'zh']) {
    if (!project.desc?.[locale]?.trim()) fail(`${where}: empty ${locale} description`);
    if (!project.detail?.[locale]?.trim()) fail(`${where}: empty ${locale} detail`);
    for (const point of project.points ?? []) {
      if (!point[locale]?.trim()) fail(`${where}: empty ${locale} highlight`);
    }
  }
  if (project.origin === 'fork') {
    if (!project.forkOf?.owner || !project.forkOf?.name || !project.forkOf?.url) {
      fail(`${where}: fork is missing upstream credit`);
    }
    if (project.status !== 'fork') fail(`${where}: fork should use the fork status`);
  } else if (project.forkOf) {
    fail(`${where}: original work has fork metadata`);
  }
  if (project.featured != null) {
    if (!Number.isInteger(project.featured) || project.featured < 1) {
      fail(`${where}: invalid featured rank`);
    }
    if (featured.has(project.featured)) fail(`${where}: duplicate featured rank ${project.featured}`);
    featured.add(project.featured);
  }
  if (project.origin === 'original' && !project.image && !project.points?.length && project.featured != null) {
    fail(`${where}: featured original should have an image or highlights`);
  }
  if (counts.has(project.repo)) counts.set(project.repo, counts.get(project.repo) + 1);

  for (const image of [project.image, ...(project.gallery ?? [])].filter(Boolean)) {
    const imagePath = path.join(root, 'public/assets/projects', image);
    try {
      await access(imagePath, constants.R_OK);
    } catch {
      fail(`${where}: missing visual ${image}`);
    }
  }
  for (const [kind, url] of [
    ['demo', project.links?.demo],
    ...(project.resources ?? []).map((resource) => ['resource', resource.url]),
    ['upstream', project.forkOf?.url],
  ]) {
    if (url && !/^https:\/\//.test(url)) fail(`${where}: ${kind} URL is not HTTPS: ${url}`);
  }
}

for (const repo of repos) {
  if (!repo.role?.en || !repo.role?.zh || !repo.coverage?.en || !repo.coverage?.zh) {
    fail(`repository "${repo.name}": missing bilingual role or coverage note`);
  }
  const actual = counts.get(repo.name) ?? 0;
  if (actual !== repo.projectCount) {
    fail(`repository "${repo.name}": ledger says ${repo.projectCount}, catalogue has ${actual}`);
  }
  if (repo.fork && !repo.parent?.url) fail(`repository "${repo.name}": fork is missing its parent`);
  if (!repo.fork && repo.parent) fail(`repository "${repo.name}": original repo has parent metadata`);
}

const contributing = repos.filter((repo) => repo.projectCount > 0);
if (contributing.length !== 24) fail(`Expected 24 contributing repositories, found ${contributing.length}`);
if (repos.filter((repo) => repo.projectCount === 0).length !== 7) {
  fail('Expected 7 supporting/archive repositories');
}
if (projects.filter((project) => project.origin === 'fork').length !== 8) {
  fail('Expected 8 clearly credited forks');
}

if (errors.length) {
  console.error(`✗ Catalogue validation failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

const byCategory = Object.fromEntries(
  categories.map((category) => [
    category,
    projects.filter((project) => project.category === category).length,
  ]),
);
const images = new Set(projects.flatMap((project) => [project.image, ...(project.gallery ?? [])]).filter(Boolean));

console.log('✓ Catalogue valid');
console.log(`  repositories: ${repos.length} (${contributing.length} contributing, ${repos.length - contributing.length} supporting/archive)`);
console.log(`  projects: ${projects.length} (${projects.filter((p) => p.origin === 'original').length} original, ${projects.filter((p) => p.origin === 'fork').length} forks)`);
console.log(`  featured: ${featured.size}; local visuals: ${images.size}`);
console.log('  by discipline:', byCategory);
