import rawRepos from './repos.json';
import rawProjects from './projects.json';

export type Lang = 'en' | 'zh';
export type Theme = 'dark' | 'light';
export type Localized = { en: string; zh: string };

export type CategoryId =
  | 'ai'
  | 'robotics'
  | 'apps'
  | 'hardware'
  | 'tools'
  | 'games'
  | 'systems'
  | 'writing'
  | 'open-source';

export type ProjectStatus =
  | 'active'
  | 'experiment'
  | 'deprecated'
  | 'concept'
  | 'research'
  | 'fork';

export type ImageTone = 'ink' | 'paper' | 'warm';

export interface Repo {
  name: string;
  language: string | null;
  updated: string;
  created: string;
  stars: number;
  fork: boolean;
  archived: boolean;
  homepage: string | null;
  projectCount: number;
  role: Localized;
  coverage: Localized;
  parent: { owner: string; name: string; url: string } | null;
}

export interface ResourceLink {
  label: string;
  url: string;
}

export interface Project {
  id: string;
  title: string;
  repo: string;
  path: string;
  kind: 'tree' | 'blob';
  category: CategoryId;
  origin: 'original' | 'fork';
  status: ProjectStatus;
  desc: Localized;
  detail: Localized;
  tags: string[];
  featured?: number;
  image?: string;
  imageFit?: 'cover' | 'contain';
  tone?: ImageTone;
  gallery?: string[];
  points?: Localized[];
  links?: { demo?: string };
  resources?: ResourceLink[];
  forkOf?: { owner: string; name: string; url: string };
}

export const repos = rawRepos as Repo[];
export const projects = rawProjects as Project[];

export const repoByName = new Map(repos.map((repo) => [repo.name, repo]));
export const projectById = new Map(projects.map((project) => [project.id, project]));
export const projectNumber = new Map(projects.map((project, index) => [project.id, index + 1]));

export const CATEGORY_ORDER: CategoryId[] = [
  'ai',
  'robotics',
  'apps',
  'hardware',
  'tools',
  'games',
  'systems',
  'writing',
  'open-source',
];

export const categoryMeta: Record<
  CategoryId,
  { label: string; short: Localized; blurb: Localized }
> = {
  ai: {
    label: 'ai',
    short: { en: 'AI / ML', zh: 'AI / ML' },
    blurb: {
      en: 'Models, datasets and experiments across vision, language and learning.',
      zh: '橫跨視覺、語言與學習的模型、資料集和實驗。',
    },
  },
  robotics: {
    label: 'robotics',
    short: { en: 'Robotics', zh: '機械人' },
    blurb: {
      en: 'Manipulation, adaptation and simulation on real arms and digital twins.',
      zh: '在真實機械臂與數位孿生上的操作、適應與模擬。',
    },
  },
  apps: {
    label: 'apps',
    short: { en: 'Apps', zh: '應用程式' },
    blurb: {
      en: 'SwiftUI, Flutter and cross-platform interfaces with a point of view.',
      zh: '有明確想法的 SwiftUI、Flutter 與跨平台介面。',
    },
  },
  hardware: {
    label: 'hardware',
    short: { en: 'Hardware', zh: '硬件與 CAD' },
    blurb: {
      en: 'KiCad boards, printed shells and physical objects that leave the screen.',
      zh: 'KiCad 電路板、打印外殼，以及離開螢幕的實體作品。',
    },
  },
  tools: {
    label: 'tools',
    short: { en: 'Tools & Web', zh: '工具與 Web' },
    blurb: {
      en: 'Small software with a real job to do — in the browser, terminal or editor.',
      zh: '在瀏覽器、終端或編輯器內真正解決問題的小型軟件。',
    },
  },
  games: {
    label: 'games',
    short: { en: 'Games', zh: '遊戲與玩物' },
    blurb: {
      en: 'Playful systems and tiny games built to understand the mechanics.',
      zh: '為了理解箇中機制而造的小遊戲與玩味系統。',
    },
  },
  systems: {
    label: 'systems',
    short: { en: 'Systems', zh: '系統與語言' },
    blurb: {
      en: 'Kernels, interpreters and languages close to the metal — or to the poem.',
      zh: '貼近硬件的核心、直譯器與語言，有時也貼近一首詩。',
    },
  },
  writing: {
    label: 'writing',
    short: { en: 'Writing & Talks', zh: '寫作與分享' },
    blurb: {
      en: 'Research logs, technical essays, conference talks and community workshops.',
      zh: '研究筆記、技術文章、會議演講與社群工作坊。',
    },
  },
  'open-source': {
    label: 'open-source',
    short: { en: 'Open Source', zh: '開源與 Fork' },
    blurb: {
      en: 'Upstream projects kept close, each credited to its original authors.',
      zh: '保存在身邊的上游專案，全部標明原作者與出處。',
    },
  },
};

export const STATUS_LABEL: Record<ProjectStatus, Localized> = {
  active: { en: 'Active', zh: '持續發展' },
  experiment: { en: 'Experiment', zh: '實驗' },
  deprecated: { en: 'Deprecated upstream', zh: '上游已停更' },
  concept: { en: 'Concept', zh: '構思' },
  research: { en: 'Research', zh: '研究' },
  fork: { en: 'Fork', zh: 'Fork' },
};

export const categoryCounts = Object.fromEntries(
  CATEGORY_ORDER.map((id) => [id, projects.filter((project) => project.category === id).length]),
) as Record<CategoryId, number>;

export const contributingRepos = repos
  .filter((repo) => repo.projectCount > 0)
  .sort((a, b) => b.projectCount - a.projectCount || a.name.localeCompare(b.name));

export const stats = {
  repos: repos.length,
  projects: projects.length,
  originals: projects.filter((project) => project.origin === 'original').length,
  forks: projects.filter((project) => project.origin === 'fork').length,
  disciplines: CATEGORY_ORDER.length,
  forkRepos: repos.filter((repo) => repo.fork).length,
  originalRepos: repos.filter((repo) => !repo.fork).length,
  technologies: new Set(projects.flatMap((project) => project.tags)).size,
};

export function repoUrl(repoName: string): string {
  return `https://github.com/dev1virtuoso/${encodeURIComponent(repoName)}`;
}

export function projectUrl(project: Project): string {
  const base = repoUrl(project.repo);
  if (!project.path) return base;
  const encodedPath = project.path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${base}/${project.kind === 'blob' ? 'blob' : 'tree'}/main/${encodedPath}`;
}

export function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/projects/${file}`;
}

export function profileAssetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/profile/${file}`;
}

export function projectUpdated(project: Project): string {
  return repoByName.get(project.repo)?.updated ?? '';
}

export function projectYear(project: Project): string {
  return projectUpdated(project).slice(0, 4);
}

export const featuredProjects = projects
  .filter((project) => project.featured != null)
  .sort((a, b) => (a.featured ?? 99) - (b.featured ?? 99));

export const featuredForHome = featuredProjects.slice(0, 6);

export function formatUpdated(date: string, lang: Lang): string {
  if (!date) return '—';
  const [year, month, day] = date.split('-').map(Number);
  if (lang === 'zh') return `${year} 年 ${month} 月 ${day} 日`;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
