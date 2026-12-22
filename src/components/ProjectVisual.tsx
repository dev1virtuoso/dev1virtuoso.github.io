import { CategoryIcon } from './CategoryIcon';
import {
  assetUrl,
  categoryMeta,
  type Project,
} from '../data';
import { useUi } from '../lib/ui';

type Props = {
  project: Project;
  variant?: 'card' | 'drawer' | 'thumb';
  image?: string;
  className?: string;
};

export function ProjectVisual({ project, variant = 'card', image, className = '' }: Props) {
  const { lang } = useUi();
  const src = image ?? project.image;
  const fit = image ? 'cover' : (project.imageFit ?? 'cover');
  const tone = image ? project.tone ?? 'ink' : (project.tone ?? 'ink');

  return (
    <div
      className={`project-visual project-visual--${variant} tone-${tone} cat-${project.category} ${
        src ? 'has-image' : 'has-glyph'
      } ${src ? `is-${fit}` : ''} ${className}`}
      style={{ ['--cat' as string]: `var(--cat-${project.category})` }}
    >
      {src ? (
        <img
          src={assetUrl(src)}
          alt={`${project.title} — ${categoryMeta[project.category].short[lang]}`}
          loading={variant === 'drawer' ? 'eager' : 'lazy'}
          decoding="async"
          style={{ objectFit: image ? 'cover' : fit }}
        />
      ) : (
        <div className="project-visual__glyph" aria-hidden="true">
          <span className="project-visual__rings" />
          <CategoryIcon category={project.category} size={variant === 'drawer' ? 56 : 30} strokeWidth={1.3} />
          <span className="project-visual__code">
            {project.category.toUpperCase().slice(0, 3)} / {String(project.id.length).padStart(2, '0')}
          </span>
          <span className="project-visual__title">{project.title}</span>
        </div>
      )}
      <span className="project-visual__corner project-visual__corner--tl" aria-hidden="true" />
      <span className="project-visual__corner project-visual__corner--br" aria-hidden="true" />
    </div>
  );
}
