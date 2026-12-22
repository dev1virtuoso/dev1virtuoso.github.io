import { Link } from 'react-router-dom';

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Carson Wu — home">
      <svg className="brand__mark" viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="12.5" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.45" />
        <ellipse
          cx="22"
          cy="22"
          rx="20"
          ry="7.5"
          fill="none"
          stroke="var(--accent-2)"
          strokeWidth="1.4"
          transform="rotate(-28 22 22)"
        />
        <circle cx="22" cy="22" r="4" fill="var(--accent)" />
        <circle cx="36.5" cy="13.5" r="2" fill="var(--accent-2)" />
      </svg>
      <span className="brand__word">
        <span>Carson Wu</span>
        <small>dev1virtuoso</small>
      </span>
    </Link>
  );
}
