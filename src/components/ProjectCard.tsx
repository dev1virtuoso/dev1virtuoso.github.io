import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  categoryMeta,
  projectNumber,
  STATUS_LABEL,
  type Project,
} from '../data';
import { useUi } from '../lib/ui';
import { ProjectVisual } from './ProjectVisual';

export function ProjectCard({
  project,
  index,
}: {
  project: Project;
  index: number;
}) {
  const { lang, tx } = useUi();
  const location = useLocation();
  const number = String(projectNumber.get(project.id) ?? index + 1).padStart(3, '0');
  const isFork = project.origin === 'fork';
  const isMuted = project.status === 'deprecated';

  return (
    <Link
      to={{ pathname: `/projects/${project.id}`, search: location.search }}
      className={`project-card ${isMuted ? 'is-deprecated' : ''}`}
      style={{
        ['--cat' as string]: `var(--cat-${project.category})`,
        ['--card-index' as string]: index % 12,
      }}
      aria-label={`${project.title} — ${tx('open project details', '開啟專案詳情')}`}
    >
      <div className="project-card__media">
        <ProjectVisual project={project} variant="card" />
        <span className="project-card__number mono">P.{number}</span>
        <span className={`project-card__origin ${isFork ? 'is-fork' : ''}`}>
          {isFork ? tx('Fork', 'Fork') : tx('Original', '原創')}
        </span>
      </div>

      <div className="project-card__body">
        <div className="project-card__meta">
          <span className="project-card__cat">
            {categoryMeta[project.category].short[lang]}
          </span>
          <span className="project-card__dot" aria-hidden="true" />
          <span className="mono project-card__repo">{project.repo}</span>
        </div>
        <h3>{project.title}</h3>
        <p>{project.desc[lang]}</p>
        <div className="project-card__foot">
          <ul className="project-card__tags" aria-label={tx('Technologies', '技術')}>
            {project.tags.slice(0, 3).map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <span className="project-card__arrow" aria-hidden="true">
            <ArrowUpRight size={18} />
          </span>
        </div>
        {isMuted && (
          <span className="project-card__status">{STATUS_LABEL[project.status][lang]}</span>
        )}
      </div>
    </Link>
  );
}
