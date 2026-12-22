import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUpRight,
  Search,
  Shuffle,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CATEGORY_ORDER,
  categoryCounts,
  categoryMeta,
  contributingRepos,
  projectUpdated,
  projects,
  stats,
  type CategoryId,
} from '../data';
import { useReveal } from '../lib/hooks';
import { useUi } from '../lib/ui';
import { ProjectCard } from '../components/ProjectCard';
import { RepoLedger } from '../components/RepoLedger';
import { CategoryIcon } from '../components/CategoryIcon';

const PAGE_SIZE = 12;
type OriginFilter = 'all' | 'original' | 'fork';
type SortKey = 'featured' | 'recent' | 'title';
const ORIGIN_VALUES: OriginFilter[] = ['all', 'original', 'fork'];
const SORT_VALUES: SortKey[] = ['featured', 'recent', 'title'];

function parseCategory(value: string | null): CategoryId | 'all' {
  return value && (CATEGORY_ORDER as string[]).includes(value) ? (value as CategoryId) : 'all';
}
function parseOrigin(value: string | null): OriginFilter {
  return value && (ORIGIN_VALUES as string[]).includes(value) ? (value as OriginFilter) : 'all';
}
function parseSort(value: string | null): SortKey {
  return value && (SORT_VALUES as string[]).includes(value) ? (value as SortKey) : 'featured';
}

export default function ProjectsPage() {
  const { lang, tx } = useUi();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const q = searchParams.get('q') ?? '';
  const category = parseCategory(searchParams.get('cat'));
  const repoParam = searchParams.get('repo') ?? '';
  const repo = contributingRepos.some((item) => item.name === repoParam) ? repoParam : 'all';
  const origin = parseOrigin(searchParams.get('origin'));
  const sort = parseSort(searchParams.get('sort'));
  const [searchText, setSearchText] = useState(q);
  const lastRequestedQ = useRef(q);
  const deferredQ = useDeferredValue(searchText);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const setParam = useCallback(
    (key: string, value: string, defaultValue: string) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (!value || value === defaultValue) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  // Keep the input local and immediate while the URL catches up after a short
  // pause. Binding a fast typist straight to router search params can drop
  // keystrokes while the navigation transition is still pending.
  useEffect(() => {
    if (q === lastRequestedQ.current) return;
    lastRequestedQ.current = q;
    setSearchText(q);
  }, [q]);

  useEffect(() => {
    if (searchText === lastRequestedQ.current) return;
    const timer = window.setTimeout(() => {
      lastRequestedQ.current = searchText;
      setParam('q', searchText, '');
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchText, setParam]);

  const chooseCategory = useCallback(
    (next: CategoryId | 'all') => setParam('cat', next, 'all'),
    [setParam],
  );

  const chooseRepo = useCallback(
    (name: string) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          next.set('repo', name);
          next.delete('cat');
          next.delete('origin');
          next.delete('q');
          return next;
        },
        { replace: true },
      );
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    },
    [setSearchParams],
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [deferredQ, category, repo, origin, sort]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
      if (
        (!typing && event.key === '/') ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')
      ) {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const needle = deferredQ.trim().toLowerCase();
    const list = projects.filter((project) => {
      if (category !== 'all' && project.category !== category) return false;
      if (repo !== 'all' && project.repo !== repo) return false;
      if (origin !== 'all' && project.origin !== origin) return false;
      if (!needle) return true;
      const haystack = [
        project.title,
        project.repo,
        project.path,
        project.tags.join(' '),
        project.status,
        project.desc.en,
        project.desc.zh,
        project.detail.en,
        project.detail.zh,
      ]
        .join('\n')
        .toLowerCase();
      return needle
        .split(/\s+/)
        .filter(Boolean)
        .every((term) => haystack.includes(term));
    });

    return list.sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title, lang === 'zh' ? 'zh-Hant' : 'en');
      if (sort === 'recent') {
        return (
          projectUpdated(b).localeCompare(projectUpdated(a)) ||
          (a.featured ?? 99) - (b.featured ?? 99) ||
          a.title.localeCompare(b.title)
        );
      }
      return (
        (a.featured ?? 999) - (b.featured ?? 999) ||
        projectUpdated(b).localeCompare(projectUpdated(a)) ||
        a.title.localeCompare(b.title)
      );
    });
  }, [deferredQ, category, repo, origin, sort, lang]);

  const visible = filtered.slice(0, visibleCount);
  const hasActiveFilters =
    !!searchText || category !== 'all' || repo !== 'all' || origin !== 'all' || sort !== 'featured';
  const remaining = Math.max(0, filtered.length - visible.length);
  const nextBatch = Math.min(PAGE_SIZE, remaining);
  const revealRef = useReveal<HTMLDivElement>([lang, visible.length, visible.map((p) => p.id).join(',')]);

  const surpriseMe = () => {
    if (!filtered.length) return;
    const pool = filtered.length > 1 ? filtered.filter((item) => item.id !== undefined) : filtered;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    navigate({ pathname: `/projects/${pick.id}`, search: location.search });
  };

  const maxCategoryCount = Math.max(...Object.values(categoryCounts));

  return (
    <div className="projects-page">
      <div ref={revealRef}>
        <header className="projects-hero container">
          <div className="projects-hero__copy reveal">
            <span className="eyebrow">
              {tx('The complete index', '完整專案索引')}
              <span className="eyebrow__sep" aria-hidden="true" />
              <span className="mono">UPDATED 22.12.2026</span>
            </span>
            <h1>
              {tx('Every project.', '每個專案。')}
              <em>{tx('One place.', '集中一處。')}</em>
            </h1>
            <p>
              {tx(
                '93 projects pulled from every corner of 31 public repositories — including the many ideas hidden inside monorepos. Search it, filter it, and follow any entry back to its source.',
                '由 31 個公開倉庫的每個角落整理出 93 個專案，包括 monorepo 內許多容易被忽略的想法。搜尋、篩選，再沿每個條目回到原始碼。',
              )}
            </p>
            <div className="projects-hero__quick">
              <span>
                <b>{stats.originals}</b> {tx('original', '原創')}
              </span>
              <span>
                <b>{stats.forks}</b> {tx('credited forks', '具署名的 fork')}
              </span>
              <span>
                <b>{stats.originalRepos + stats.forkRepos}</b> {tx('repositories', '倉庫')}
              </span>
            </div>
          </div>

          <aside className="index-panel reveal" aria-label={tx('Index overview', '索引概覽')}>
            <div className="index-panel__bar mono">
              <span>index_overview.json</span>
              <span className="orb-status">
                <i aria-hidden="true" />
                synced
              </span>
            </div>
            <div className="index-panel__total">
              <strong>{stats.projects}</strong>
              <div>
                <span>{tx('indexed works', '已索引作品')}</span>
                <small className="mono">
                  {tx('across', '分佈於')} {stats.repos} {tx('repos', '個倉庫')}
                </small>
              </div>
            </div>
            <div className="index-panel__dist">
              {CATEGORY_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`dist-row ${category === id ? 'is-active' : ''}`}
                  onClick={() => {
                    chooseCategory(id);
                    window.setTimeout(
                      () =>
                        resultsRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        }),
                      30,
                    );
                  }}
                  title={`${tx('Filter by', '篩選')} ${categoryMeta[id].short[lang]}`}
                >
                  <span className="dist-row__name">
                    <CategoryIcon category={id} size={13} aria-hidden="true" />
                    {categoryMeta[id].short[lang]}
                  </span>
                  <span className="dist-row__track" aria-hidden="true">
                    <span
                      className="dist-row__bar"
                      style={{
                        width: `${(categoryCounts[id] / maxCategoryCount) * 100}%`,
                        background: `var(--cat-${id})`,
                      }}
                    />
                  </span>
                  <span className="dist-row__count mono">{categoryCounts[id]}</span>
                </button>
              ))}
            </div>
          </aside>
        </header>

        <section className="index-section container" aria-label={tx('Project index', '專案索引')}>
          <div className="index-toolbar" ref={resultsRef}>
            <div className="index-toolbar__search">
              <Search size={20} aria-hidden="true" />
              <input
                ref={searchRef}
                id="project-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder={tx(
                  'Search 93 projects, tools, repositories…',
                  '搜尋 93 個專案、工具、倉庫…',
                )}
                aria-label={tx('Search projects', '搜尋專案')}
                autoComplete="off"
                spellCheck={false}
              />
              {searchText ? (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => {
                    setSearchText('');
                    searchRef.current?.focus();
                  }}
                  aria-label={tx('Clear search', '清除搜尋')}
                >
                  <X size={17} aria-hidden="true" />
                </button>
              ) : (
                <span className="search-hint mono" aria-hidden="true">
                  <kbd>⌘</kbd>
                  <kbd>K</kbd>
                </span>
              )}
              <button
                type="button"
                className="btn btn--ghost btn--small surprise-btn"
                onClick={surpriseMe}
                disabled={!filtered.length}
              >
                <Shuffle size={15} aria-hidden="true" />
                {tx('Surprise me', '隨機抽一個')}
              </button>
            </div>

            <div className="index-toolbar__filters">
              <div
                className="category-pills"
                role="group"
                aria-label={tx('Filter by discipline', '按領域篩選')}
              >
                <button
                  type="button"
                  className={`category-pill ${category === 'all' ? 'is-active' : ''}`}
                  onClick={() => chooseCategory('all')}
                  aria-pressed={category === 'all'}
                >
                  {tx('All', '全部')}
                  <span className="mono">{stats.projects}</span>
                </button>
                {CATEGORY_ORDER.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`category-pill category-pill--${id} ${
                      category === id ? 'is-active' : ''
                    }`}
                    onClick={() => chooseCategory(id)}
                    aria-pressed={category === id}
                    style={{ ['--cat' as string]: `var(--cat-${id})` }}
                  >
                    {categoryMeta[id].short[lang]}
                    <span className="mono">{categoryCounts[id]}</span>
                  </button>
                ))}
              </div>

              <div className="index-selects">
                <label className="select-field">
                  <span className="sr-only">{tx('Repository', '倉庫')}</span>
                  <select
                    value={repo}
                    onChange={(event) => setParam('repo', event.target.value, 'all')}
                    aria-label={tx('Filter by repository', '按倉庫篩選')}
                  >
                    <option value="all">{tx('All repos', '所有倉庫')}</option>
                    {contributingRepos.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.name} ({item.projectCount})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="select-field">
                  <span className="sr-only">{tx('Origin', '來源')}</span>
                  <select
                    value={origin}
                    onChange={(event) => setParam('origin', event.target.value, 'all')}
                    aria-label={tx('Filter by origin', '按來源篩選')}
                  >
                    <option value="all">{tx('All origins', '全部來源')}</option>
                    <option value="original">{tx('Originals only', '只顯示原創')}</option>
                    <option value="fork">{tx('Forks only', '只顯示 Fork')}</option>
                  </select>
                </label>
                <label className="select-field">
                  <span className="sr-only">{tx('Sort projects', '專案排序')}</span>
                  <select
                    value={sort}
                    onChange={(event) => setParam('sort', event.target.value, 'featured')}
                    aria-label={tx('Sort projects', '專案排序')}
                  >
                    <option value="featured">{tx('Featured', '精選')}</option>
                    <option value="recent">{tx('Recent', '最近更新')}</option>
                    <option value="title">{tx('A → Z', 'A → Z')}</option>
                  </select>
                </label>
              </div>
            </div>
          </div>

          <div className="results-bar">
            <p aria-live="polite">
              <SlidersHorizontal size={15} aria-hidden="true" />
              {tx('Showing', '顯示')} <strong>{visible.length}</strong> {tx('of', '/')}{' '}
              <strong>{filtered.length}</strong>{' '}
              {filtered.length === 1 ? tx('project', '個專案') : tx('projects', '個專案')}
              {category !== 'all' && (
                <span className="results-bar__context">
                  {' '}
                  · {categoryMeta[category].short[lang]}
                </span>
              )}
              {repo !== 'all' && <span className="results-bar__context"> · {repo}</span>}
            </p>
            {hasActiveFilters && (
              <button type="button" className="clear-filters" onClick={clearFilters}>
                <X size={14} aria-hidden="true" />
                {tx('Clear filters', '清除篩選')}
              </button>
            )}
          </div>

          {visible.length > 0 ? (
            <>
              <div className="projects-grid">
                {visible.map((project, index) => (
                  <ProjectCard key={project.id} project={project} index={index} />
                ))}
              </div>
              <div className="load-more">
                {remaining > 0 ? (
                  <>
                    <button
                      type="button"
                      className="btn btn--primary load-more__button"
                      onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                    >
                      <span>
                        {tx('Load', '載入')} {nextBatch} {tx('more', '個')}
                      </span>
                      <ArrowDown size={17} aria-hidden="true" />
                    </button>
                    <span className="mono load-more__note">
                      {remaining} {tx('still waiting below', '個尚未載入')}
                    </span>
                  </>
                ) : (
                  <span className="load-more__end mono">
                    <span aria-hidden="true">✦</span>
                    {tx(
                      'End of the index — every matching project is on screen.',
                      '索引到此為止——所有符合條件的專案已全部顯示。',
                    )}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-state__symbol" aria-hidden="true">
                <Search size={34} strokeWidth={1.2} />
                <span />
              </div>
              <h2>{tx('No projects match that combination.', '沒有符合這組條件的專案。')}</h2>
              <p>
                {tx(
                  'Try a broader search, another discipline, or reset everything and start again.',
                  '試試更闊的搜尋、另一個領域，或清除全部條件重新開始。',
                )}
              </p>
              <button type="button" className="btn btn--primary" onClick={clearFilters}>
                {tx('Reset the index', '重設索引')}
                <ArrowUpRight size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        <RepoLedger onSelect={chooseRepo} />
      </div>
      <Outlet />
    </div>
  );
}
