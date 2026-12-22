import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  GitFork,
  Star,
  X,
} from 'lucide-react';
import {
  categoryMeta,
  formatUpdated,
  projectById,
  projectNumber,
  projectUrl,
  projects,
  repoByName,
  repoUrl,
  STATUS_LABEL,
  type Project,
} from '../data';
import { useUi } from '../lib/ui';
import { CategoryIcon } from './CategoryIcon';
import { ProjectVisual } from './ProjectVisual';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ProjectDrawer() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { lang, tx } = useUi();
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const project = projectId ? projectById.get(projectId) : undefined;

  const close = useCallback(() => {
    navigate(`/projects${location.search}`);
  }, [location.search, navigate]);

  const goToProject = useCallback(
    (next: Project) => {
      navigate({ pathname: `/projects/${next.id}`, search: location.search });
    },
    [location.search, navigate],
  );

  useEffect(() => {
    setCopied(false);
  }, [projectId]);

  useEffect(() => {
    if (!project) return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((element) => element.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [project, close]);

  const { previous, next } = useMemo(() => {
    if (!project) return { previous: null, next: null };
    const index = projects.findIndex((item) => item.id === project.id);
    return {
      previous: projects[(index - 1 + projects.length) % projects.length],
      next: projects[(index + 1) % projects.length],
    };
  }, [project]);

  if (!project || !projectId) return null;

  const repo = repoByName.get(project.repo);
  const number = String(projectNumber.get(project.id) ?? 0).padStart(3, '0');
  const source = projectUrl(project);
  const demo = project.links?.demo;
  const isFork = project.origin === 'fork';
  const gallery = project.gallery ?? [];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return createPortal(
    <div className="drawer-root">
      <button
        type="button"
        className="drawer-backdrop"
        onClick={close}
        aria-label={tx('Close project details', '關閉專案詳情')}
        tabIndex={-1}
      />
      <aside
        ref={panelRef}
        className={`project-drawer cat-${project.category}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        style={{ ['--cat' as string]: `var(--cat-${project.category})` }}
      >
        <div className="project-drawer__top">
          <span className="mono project-drawer__index">P.{number}</span>
          <span className="project-drawer__topline" aria-hidden="true" />
          <button
            type="button"
            className="icon-button icon-button--square"
            onClick={copyLink}
            aria-label={tx('Copy link to this project', '複製此專案連結')}
            title={tx('Copy link', '複製連結')}
          >
            {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          </button>
          <button
            ref={closeRef}
            type="button"
            className="icon-button icon-button--square project-drawer__close"
            onClick={close}
            aria-label={tx('Close project details', '關閉專案詳情')}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="project-drawer__scroll">
          <header className="project-drawer__header">
            <div className="project-drawer__eyebrow">
              <span className="category-mark">
                <CategoryIcon category={project.category} size={14} aria-hidden="true" />
                {categoryMeta[project.category].short[lang]}
              </span>
              <span className={`status-badge status-badge--${project.status}`}>
                {STATUS_LABEL[project.status][lang]}
              </span>
              {isFork && (
                <span className="status-badge status-badge--fork">
                  <GitFork size={12} aria-hidden="true" />
                  {tx('Fork', 'Fork')}
                </span>
              )}
            </div>
            <h2 id="drawer-title">{project.title}</h2>
            <p className="project-drawer__lede">{project.desc[lang]}</p>
          </header>

          <ProjectVisual project={project} variant="drawer" />

          {gallery.length > 0 && (
            <div className={`project-drawer__gallery ${gallery.length === 1 ? 'is-single' : ''}`}>
              {gallery.map((image) => (
                <ProjectVisual
                  key={image}
                  project={project}
                  variant="thumb"
                  image={image}
                  className="drawer-gallery-visual"
                />
              ))}
            </div>
          )}

          {project.forkOf && (
            <div className="fork-note">
              <GitFork size={17} aria-hidden="true" />
              <p>
                {tx('This is a fork of ', '此倉庫是 ')}
                <a href={project.forkOf.url} target="_blank" rel="noreferrer">
                  {project.forkOf.owner}/{project.forkOf.name}
                </a>
                {tx(
                  '. The original idea and most of the code belong to its upstream authors.',
                  ' 的 fork；原創構思與大部分程式碼屬於上游作者。',
                )}
              </p>
            </div>
          )}

          <section className="project-drawer__section">
            <h3 className="mono section-label">{tx('The short version', '專案簡介')}</h3>
            <p className="project-drawer__detail">{project.detail[lang]}</p>
          </section>

          {project.points && project.points.length > 0 && (
            <section className="project-drawer__section">
              <h3 className="mono section-label">{tx('Signals', '值得留意')}</h3>
              <ul className="signal-list">
                {project.points.map((point) => (
                  <li key={point.en}>
                    <span className="signal-list__mark" aria-hidden="true" />
                    <span>{point[lang]}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="project-drawer__section">
            <h3 className="mono section-label">{tx('Built with', '技術與工具')}</h3>
            <ul className="tag-cloud">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </section>

          <section className="project-drawer__section source-card">
            <div className="source-card__head">
              <h3 className="mono section-label">{tx('Source', '來源')}</h3>
              <span className="mono source-card__repo-path">
                {project.repo}
                {project.path ? ` / ${project.path}` : ''}
              </span>
            </div>
            <dl className="source-meta">
              <div>
                <dt>{tx('Repository', '倉庫')}</dt>
                <dd>
                  <a href={repoUrl(project.repo)} target="_blank" rel="noreferrer">
                    {project.repo}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </dd>
              </div>
              <div>
                <dt>{tx('Primary language', '主要語言')}</dt>
                <dd>{repo?.language ?? tx('Multiple', '多種')}</dd>
              </div>
              <div>
                <dt>{tx('Indexed works in repo', '倉庫內已索引作品')}</dt>
                <dd>{repo?.projectCount ?? '—'}</dd>
              </div>
              <div>
                <dt>{tx('Repo last updated', '倉庫最後更新')}</dt>
                <dd>{formatUpdated(repo?.updated ?? '', lang)}</dd>
              </div>
            </dl>
            <div className="source-card__dates">
              <span>
                <Clock3 size={13} aria-hidden="true" />
                {tx('Repository snapshot', '倉庫資料快照')} · {formatUpdated(repo?.updated ?? '', lang)}
              </span>
              <span>
                <Star size={13} aria-hidden="true" />
                {repo?.stars ?? 0} {tx('stars', '星')}
              </span>
            </div>
          </section>

          {project.resources && project.resources.length > 0 && (
            <section className="project-drawer__section">
              <h3 className="mono section-label">{tx('Elsewhere', '延伸連結')}</h3>
              <ul className="resource-links">
                {project.resources.map((resource) => (
                  <li key={resource.url}>
                    <a href={resource.url} target="_blank" rel="noreferrer">
                      <ExternalLink size={15} aria-hidden="true" />
                      {resource.label}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="project-drawer__actions">
            <a className="btn btn--primary" href={source} target="_blank" rel="noreferrer">
              {tx('Open source on GitHub', '在 GitHub 查看原始碼')}
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            {demo && (
              <a className="btn btn--ghost" href={demo} target="_blank" rel="noreferrer">
                {tx('Open live project', '開啟線上版本')}
                <ExternalLink size={16} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <footer className="project-drawer__pager">
          {previous && (
            <button type="button" onClick={() => goToProject(previous)} className="drawer-pager-btn">
              <ArrowLeft size={17} aria-hidden="true" />
              <span>
                <small>{tx('Previous project', '上一個專案')}</small>
                {previous.title}
              </span>
            </button>
          )}
          {next && (
            <button
              type="button"
              onClick={() => goToProject(next)}
              className="drawer-pager-btn drawer-pager-btn--next"
            >
              <span>
                <small>{tx('Next project', '下一個專案')}</small>
                {next.title}
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          )}
        </footer>
      </aside>
    </div>,
    document.body,
  );
}
