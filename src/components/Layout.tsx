import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Languages,
  Mail,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { Brand } from './Brand';
import { GithubIcon } from './GithubIcon';
import { useUi } from '../lib/ui';
import { scrollToSection } from '../lib/hooks';
import { stats } from '../data';

function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="scroll-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}

export function ScrollManager() {
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;
    // Opening, changing or closing a project drawer should leave the index
    // exactly where the visitor left it. Every other route change starts at
    // the top of the new page.
    if (previous.startsWith('/projects') && pathname.startsWith('/projects')) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function Header() {
  const { lang, theme, toggleLang, toggleTheme, tx } = useUi();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const onHome = location.pathname === '/';
  const goToSection = (id: string) => {
    setMenuOpen(false);
    if (onHome) {
      window.setTimeout(() => scrollToSection(id), 40);
    } else {
      navigate('/');
      window.setTimeout(() => scrollToSection(id), 240);
    }
  };

  return (
    <>
      <ScrollProgress />
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="site-header__inner container-wide">
          <Brand />

          <nav className="desktop-nav" aria-label={tx('Primary navigation', '主要導覽')}>
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'is-active' : '')}>
              {tx('Home', '首頁')}
            </NavLink>
            <NavLink
              to="/projects"
              className={({ isActive }) => (isActive ? 'is-active' : '')}
            >
              {tx('Projects', '專案')}
              <span className="nav-count">{stats.projects}</span>
            </NavLink>
            <button type="button" onClick={() => goToSection('about')}>
              {tx('About', '關於')}
            </button>
            <button type="button" onClick={() => goToSection('contact')}>
              {tx('Contact', '聯絡')}
            </button>
          </nav>

          <div className="header-tools">
            <button
              type="button"
              className="icon-button header-only-desktop"
              onClick={toggleLang}
              aria-label={tx('Switch to Traditional Chinese', '切換至英文')}
              title={lang === 'en' ? '繁體中文' : 'English'}
            >
              <Languages size={17} aria-hidden="true" />
              <span>{lang === 'en' ? '繁中' : 'EN'}</span>
            </button>
            <button
              type="button"
              className="icon-button icon-button--square"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? tx('Switch to light theme', '切換至淺色主題')
                  : tx('Switch to dark theme', '切換至深色主題')
              }
              title={theme === 'dark' ? tx('Light mode', '淺色模式') : tx('Dark mode', '深色模式')}
            >
              {theme === 'dark' ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
            </button>
            <a
              className="icon-button icon-button--square header-only-desktop"
              href="https://github.com/dev1virtuoso"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub — @dev1virtuoso"
            >
              <GithubIcon size={17} />
            </a>
            <button
              type="button"
              className="icon-button icon-button--square menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? tx('Close menu', '關閉選單') : tx('Open menu', '開啟選單')}
            >
              {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <nav aria-label={tx('Mobile navigation', '流動導覽')}>
          <button type="button" onClick={() => goToSection('top')} data-index="01">
            {tx('Home', '首頁')}
          </button>
          <Link to="/projects" data-index="02">
            {tx('All projects', '所有專案')}
          </Link>
          <button type="button" onClick={() => goToSection('about')} data-index="03">
            {tx('About', '關於')}
          </button>
          <button type="button" onClick={() => goToSection('contact')} data-index="04">
            {tx('Contact', '聯絡')}
          </button>
        </nav>
        <div className="mobile-menu__foot">
          <button type="button" onClick={toggleLang} className="btn btn--ghost btn--small">
            <Languages size={16} aria-hidden="true" />
            {lang === 'en' ? '繁體中文' : 'English'}
          </button>
          <a
            className="btn btn--ghost btn--small"
            href="mailto:carson.developer1125@gmail.com"
          >
            <Mail size={16} aria-hidden="true" />
            {tx('Email me', '電郵聯絡')}
          </a>
        </div>
      </div>
    </>
  );
}

export function Footer() {
  const { lang, tx } = useUi();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container-wide site-footer__top">
        <Brand />
        <p className="site-footer__note">
          {tx(
            'A living index built from 31 public repositories. Every fork is credited; nothing is padded.',
            '由 31 個公開倉庫整理而成的作品索引。每個 fork 都註明出處，沒有充數的項目。',
          )}
        </p>
        <div className="site-footer__links">
          <a href="https://github.com/dev1virtuoso" target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a href="mailto:carson.developer1125@gmail.com">
            Email <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a href="https://x.com/dev1virtuoso" target="_blank" rel="noreferrer">
            X <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="container-wide site-footer__bottom">
        <span>
          © {year} Carson Wu · {tx('Made with care in Hong Kong', '香港用心製作')}
        </span>
        <span className="mono">
          {tx('Data snapshot', '資料快照')} — 22.12.2026 · {lang === 'en' ? 'EN' : '繁中'}
        </span>
      </div>
    </footer>
  );
}
