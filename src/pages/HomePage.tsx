import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Asterisk,
  Code2,
  Layers3,
  MoveRight,
  Sparkles,
} from 'lucide-react';
import {
  categoryMeta,
  featuredForHome,
  profileAssetUrl,
  stats,
  type Project,
} from '../data';
import { useReveal, scrollToSection } from '../lib/hooks';
import { useUi } from '../lib/ui';
import { NeuralOrb } from '../components/NeuralOrb';
import { ProjectVisual } from '../components/ProjectVisual';
import { CategoryIcon } from '../components/CategoryIcon';
import { GithubIcon } from '../components/GithubIcon';

const MARQUEE = {
  en: [
    'Machine learning',
    'Computer vision',
    'Robotics',
    'Hardware',
    'Cantonese NLP',
    'Creative code',
    'Research',
    'Open source',
  ],
  zh: [
    '機器學習',
    '電腦視覺',
    '機械人',
    '硬件',
    '廣東話 NLP',
    '創意程式',
    '研究',
    '開源',
  ],
};

const STACK = [
  {
    key: 'core',
    label: { en: 'Core', zh: '核心' },
    items: ['Python', 'PyTorch', 'TensorFlow', 'OpenCV', 'Swift', 'TypeScript', 'C', 'C#'],
  },
  {
    key: 'build',
    label: { en: 'Make & ship', zh: '製作與交付' },
    items: ['React', 'Node.js', 'Flutter', 'KiCad', 'Blender', 'SQLite', 'Docker', 'Linux'],
  },
  {
    key: 'explore',
    label: { en: 'Exploring', zh: '正在探索' },
    items: ['Go', 'Ruby', 'ROS 2', 'MuJoCo', 'ONNX', 'Assembly', 'Rust', 'Tauri'],
  },
];

function Stat({
  value,
  label,
  note,
  suffix,
  plain,
}: {
  value: number;
  label: string;
  note?: string;
  suffix?: string;
  plain?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return;
    }
    let raf = 0;
    let started = false;
    const run = () => {
      const begin = performance.now();
      const duration = 1400;
      const step = (now: number) => {
        const progress = Math.min(1, (now - begin) / duration);
        const eased = 1 - Math.pow(1 - progress, 4);
        setDisplay(Math.round(value * eased));
        if (progress < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true;
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <div ref={ref} className="stat">
      <div className="stat__value">
        <span aria-hidden="true">{plain ? display : display.toLocaleString('en-US')}</span>
        {suffix && <span className="stat__suffix">{suffix}</span>}
        <span className="sr-only">{value}</span>
      </div>
      <div className="stat__label">{label}</div>
      {note && <div className="stat__note">{note}</div>}
    </div>
  );
}

function Marquee() {
  const { lang } = useUi();
  const words = MARQUEE[lang];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {[0, 1].map((copy) => (
          <div className="marquee__group" key={copy}>
            {words.map((word) => (
              <span className="marquee__item" key={`${copy}-${word}`}>
                <span>{word}</span>
                <Asterisk size={17} strokeWidth={1.6} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeaturedWorkCard({
  project,
  index,
}: {
  project: Project;
  index: number;
}) {
  const { lang, tx } = useUi();
  const sizeClass =
    index === 0 || index === 3
      ? 'work-card--wide'
      : index === 4 || index === 5
        ? 'work-card--half'
        : 'work-card--narrow';
  const number = String(project.featured ?? index + 1).padStart(2, '0');

  return (
    <Link
      to={`/projects/${project.id}`}
      className={`work-card ${sizeClass} reveal`}
      style={{
        ['--cat' as string]: `var(--cat-${project.category})`,
        ['--delay' as string]: `${(index % 2) * 80}ms`,
      }}
    >
      <div className="work-card__media">
        <ProjectVisual project={project} variant="drawer" />
        <span className="work-card__badge mono">
          {number} / {categoryMeta[project.category].short[lang]}
        </span>
        <span className="work-card__arrow" aria-hidden="true">
          <ArrowUpRight size={20} />
        </span>
      </div>
      <div className="work-card__body">
        <div className="work-card__kicker mono">
          <span>{tx('Selected work', '精選作品')}</span>
          <span aria-hidden="true">·</span>
          <span>{project.repo}</span>
        </div>
        <h3>{project.title}</h3>
        <p>{project.desc[lang]}</p>
        <div className="work-card__foot">
          <ul className="work-card__tags" aria-label={tx('Technologies', '技術')}>
            {project.tags.slice(0, index === 0 || index === 3 ? 4 : 3).map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <span className="work-card__cta">
            {tx('Open case', '查看專案')}
            <MoveRight size={16} aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const { lang, tx } = useUi();
  const rootRef = useReveal<HTMLDivElement>([lang]);

  const nowItems = [
    {
      tag: tx('Building', '正在建造'),
      title: 'yujin_ive_lora',
      desc: tx(
        'A LoRA fine-tune for IVE’s Yujin, with its adapter weights and dataset published on Hugging Face.',
        '為 IVE 俞真而做的 LoRA 微調，adapter 權重與資料集已發佈於 Hugging Face。',
      ),
      meta: 'LoRA · Hugging Face',
      to: '/projects/yujin-ive-lora',
    },
    {
      tag: tx('Learning', '正在學習'),
      title: 'Go & Ruby',
      desc: tx(
        'Two new languages on the workbench — deliberately stepping outside the Python-first comfort zone.',
        '兩門正在工作枱上的新語言——刻意走出以 Python 為先的舒適圈。',
      ),
      meta: tx('Always in beta', '永遠在 beta'),
    },
    {
      tag: tx('Collaborating on', '正在協作'),
      title: 'ViDiAD',
      desc: tx(
        'Stereo vision, object analytics and safety corridors for AGVs. Collaborators and fresh eyes are welcome.',
        '為 AGV 而設的立體視覺、物件分析與安全走廊；歡迎協作者與新觀點。',
      ),
      meta: 'Stereo vision · AGV',
      to: '/projects/vidiad',
    },
    {
      tag: tx('Asking for help with', '正在尋求協助'),
      title: 'L.K.O.A.',
      desc: tx(
        'A pure-vision lane-keeping and obstacle-avoidance engine for constrained edge hardware.',
        '為資源有限的邊緣硬件而設的純視覺車道保持與避障引擎。',
      ),
      meta: 'ONNX · Embedded',
      to: '/projects/lkoa',
    },
  ];

  return (
    <div ref={rootRef} className="home" id="top">
      {/* ───────────────────────── Hero ───────────────────────── */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__glow" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <div className="eyebrow hero__eyebrow reveal">
              <span className="live-dot" aria-hidden="true" />
              <span>{tx('Portfolio — 2026', '作品集 — 2026')}</span>
              <span className="eyebrow__sep" aria-hidden="true" />
              <span>{tx('Hong Kong', '香港')}</span>
              <span className="mono hero__utc">UTC+8</span>
            </div>

            <h1 id="hero-title" className="hero__name reveal" style={{ ['--delay' as string]: '80ms' }}>
              <span className="hero__name-row">
                <span className="hero__first">Carson</span>
                <span className="hero__edition mono" aria-hidden="true">
                  <span>Vol. 01</span>
                  <span>2022 — 2026</span>
                </span>
              </span>
              <span className="hero__name-row hero__name-row--last">
                <em>Wu</em>
                <span className="hero__period">.</span>
              </span>
            </h1>

            <div className="hero__pitch reveal" style={{ ['--delay' as string]: '160ms' }}>
              <p className="hero__lede">
                {tx(
                  'I turn ideas into intelligent things — from equivariant vision models and robot arms to circuit boards, apps, and the occasional Shakespearean programming language.',
                  '我把念頭變成有智慧的東西——由等變視覺模型、機械臂，到電路板、應用程式，偶爾還有一門莎士比亞程式語言。',
                )}
              </p>
              <p className="hero__bio">
                {tx(
                  'I’m Carson Wu, a Hong Kong–based developer working across AI, robotics, software and hardware. This is the complete map of what I’ve built.',
                  '我是 Carson Wu，一位立足香港、橫跨 AI、機械人、軟件與硬件的開發者。這是我至今所造作品的全部地圖。',
                )}
              </p>
            </div>

            <div className="hero__actions reveal" style={{ ['--delay' as string]: '220ms' }}>
              <Link to="/projects" className="btn btn--primary btn--large">
                <span>{tx('Explore all', '探索全部')}</span>
                <span className="btn__count mono">{stats.projects}</span>
                <ArrowDown size={17} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="btn btn--ghost btn--large"
                onClick={() => scrollToSection('about')}
              >
                {tx('Meet the builder', '認識我')}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="hero__disciplines reveal" style={{ ['--delay' as string]: '280ms' }}>
              {(['ai', 'robotics', 'hardware', 'apps'] as const).map((category) => (
                <span key={category}>
                  <CategoryIcon category={category} size={14} aria-hidden="true" />
                  {categoryMeta[category].short[lang]}
                </span>
              ))}
              <span className="hero__disciplines-more">+5</span>
            </div>
          </div>

          <div className="hero__visual reveal" style={{ ['--delay' as string]: '180ms' }}>
            <div className="orb-frame">
              <div className="orb-frame__bar">
                <div className="orb-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <span className="mono">signal_map / v.2026</span>
                <span className="mono orb-status">
                  <i aria-hidden="true" />
                  live
                </span>
              </div>
              <div className="orb-frame__stage">
                <NeuralOrb
                  label={tx(
                    'An interactive network of nodes, representing the map of Carson’s work.',
                    '一個互動節點網絡，象徵 Carson 的作品地圖。',
                  )}
                />
                <span className="orb-tag orb-tag--tl mono">01 / VISION</span>
                <span className="orb-tag orb-tag--tr mono">02 / CONTROL</span>
                <span className="orb-tag orb-tag--bl mono">03 / LANGUAGE</span>
                <span className="orb-tag orb-tag--br mono">04 / HARDWARE</span>
                <div className="orb-center" aria-hidden="true">
                  <span className="mono">dev1virtuoso</span>
                </div>
              </div>
              <div className="orb-frame__foot">
                <span>
                  <b>{stats.repos}</b> repos
                </span>
                <span>
                  <b>{stats.projects}</b> projects
                </span>
                <span>
                  <b>{String(stats.disciplines).padStart(2, '0')}</b> disciplines
                </span>
                <span className="orb-hint mono">
                  {tx('move · click to pulse', '移動 · 點擊脈衝')}
                </span>
              </div>
            </div>
            <p className="hero__figure-note">
              <span className="mono">FIG. 01</span>
              {tx(
                'A living map of a body of work. Hover to disturb it; click to send a pulse.',
                '一張會呼吸的作品地圖。移動滑鼠擾動它，點擊送出一個脈衝。',
              )}
            </p>
          </div>
        </div>
        <div className="hero__baseline container">
          <span className="mono">SCROLL TO EXPLORE</span>
          <span className="hero__baseline-line" aria-hidden="true" />
          <span className="mono">31 REPOSITORIES · 93 WORKS</span>
        </div>
      </section>

      <Marquee />

      {/* ───────────────────────── Selected work ───────────────────────── */}
      <section className="section work-section" id="work" aria-labelledby="work-title">
        <div className="container">
          <div className="section-head reveal">
            <div className="section-head__title">
              <span className="eyebrow">01 / {tx('Selected work', '精選作品')}</span>
              <h2 id="work-title">
                {tx('Made, not just', '造出來，')}
                <em>{tx('listed.', '不只列出來。')}</em>
              </h2>
            </div>
            <div className="section-head__aside">
              <p>
                {tx(
                  'Six starting points from the index — research, products, hardware, a piano score that follows your hands, and a fire you can put out.',
                  '從索引中挑出的六個起點——研究、產品、硬件、一份跟隨雙手的鋼琴樂譜，還有一場可以親手撲滅的火。',
                )}
              </p>
              <Link to="/projects" className="text-link">
                {tx('Browse all 93 projects', '瀏覽全部 93 個專案')}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="work-grid">
            {featuredForHome.map((project, index) => (
              <FeaturedWorkCard key={project.id} project={project} index={index} />
            ))}
          </div>

          <div className="work-foot reveal">
            <span className="work-foot__line" aria-hidden="true" />
            <span>
              <Sparkles size={16} aria-hidden="true" />
              {tx(
                'The index holds 85 original works and 8 carefully credited forks.',
                '索引收錄 85 項原創作品，以及 8 項註明出處的 fork。',
              )}
            </span>
            <Link to="/projects" className="btn btn--ghost btn--small">
              {tx('Open the full index', '開啟完整索引')}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ───────────────────────── About ───────────────────────── */}
      <section className="about-band" id="about" aria-labelledby="about-title">
        <div className="container about">
          <div className="about__lead reveal">
            <span className="eyebrow">02 / {tx('The person behind the commits', '提交背後的這個人')}</span>
            <h2 id="about-title">
              {tx('Software is my', '軟件，是我的')}
              <em>{tx('canvas.', '畫布。')}</em>
            </h2>
            <blockquote className="about__quote">
              <span className="about__quote-mark" aria-hidden="true">
                “
              </span>
              <p>
                {tx(
                  'Software development is an art, and I happen to be its masterful brushstroke, painting brilliance with every line of code.',
                  '軟件開發是一門藝術，而我恰好是它神來的一筆，以每行程式碼畫出光彩。',
                )}
              </p>
              <footer className="mono">— {tx('my GitHub bio', '我的 GitHub 自我介紹')}</footer>
            </blockquote>
          </div>

          <div className="about__body reveal">
            <p className="about__statement">
              {tx(
                'I learn by building the whole thing — the model, the interface, the circuit board, sometimes the poem the compiler reads.',
                '我透過親手造出整個系統來學習——模型、介面、電路板，有時甚至是一首給編譯器讀的詩。',
              )}
            </p>
            <div className="about__prose">
              <p>
                {tx(
                  'My work runs from Lie-group pose estimation and certified VLA adaptation to Cantonese language tools, a handheld virtual pet and a score follower that listens through the microphone. I like problems that refuse to stay inside one discipline.',
                  '我的作品由李群姿態估計、具憑證的 VLA 適應，一路走到廣東話語言工具、手持電子寵物，以及透過麥克風聆聽演奏的樂譜跟隨器。我喜歡那些不肯留在單一學科裏的問題。',
                )}
              </p>
              <p>
                {tx(
                  'I care about rigour you can audit, interfaces that feel alive, and work that stays legible after the demo. The code is open; the curiosity is the through-line.',
                  '我在意可被審計的嚴謹、有生命感的介面，以及示範過後仍然經得起細看的作品。程式碼是開放的，好奇心則是貫穿全部作品的那條線。',
                )}
              </p>
            </div>

            <dl className="about__facts">
              <div>
                <dt>{tx('Based in', '所在')}</dt>
                <dd>{tx('Hong Kong', '香港')}</dd>
              </div>
              <div>
                <dt>{tx('Practising', '實踐範圍')}</dt>
                <dd>AI · Robotics · Software · Hardware</dd>
              </div>
              <div>
                <dt>{tx('Learning now', '正在學習')}</dt>
                <dd>Go & Ruby</dd>
              </div>
              <div>
                <dt>{tx('For fun', '閒時')}</dt>
                <dd>
                  <Link to="/projects/sonnet-language">{tx('Esoteric poetry', '密碼詩語言')}</Link>
                  {' · '}
                  <Link to="/projects/ember">{tx('contained wildfire', '可控野火')}</Link>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Stats ───────────────────────── */}
      <section className="stat-band" aria-label={tx('Portfolio in numbers', '作品集數字')}>
        <div className="container stat-band__inner">
          <Stat value={stats.repos} label={tx('Public repositories', '公開倉庫')} note={tx('23 original · 8 forks', '23 個原創 · 8 個 fork')} />
          <Stat value={stats.projects} label={tx('Indexed works', '已索引作品')} note={tx('Every entry links to source', '每個條目連回原始碼')} />
          <Stat value={stats.disciplines} label={tx('Disciplines', '領域')} note={tx('From AI to hardware', '由 AI 走到硬件')} />
          <Stat value={2022} plain label={tx('On GitHub since', '加入 GitHub 年份')} note="dev1virtuoso" />
        </div>
      </section>

      {/* ───────────────────────── Now + toolkit ───────────────────────── */}
      <section className="section now-section" aria-labelledby="now-title">
        <div className="container">
          <div className="section-head section-head--compact reveal">
            <div className="section-head__title">
              <span className="eyebrow">03 / {tx('Current signal', '目前訊號')}</span>
              <h2 id="now-title">
                {tx('What’s on the', '工作枱上的')}
                <em>{tx('workbench.', '現在進行式。')}</em>
              </h2>
            </div>
            <div className="section-head__aside">
              <p>
                {tx(
                  'Pulled straight from the current GitHub profile: what I am building, learning, inviting help on, and asking for help with.',
                  '直接摘自目前的 GitHub 個人檔案：我正在建造、學習、邀請協作，以及正在求助的事情。',
                )}
              </p>
            </div>
          </div>

          <div className="now-grid">
            {nowItems.map((item, index) => {
              const inner = (
                <>
                  <div className="now-card__top">
                    <span className="now-card__tag mono">
                      <i aria-hidden="true" />
                      {item.tag}
                    </span>
                    <span className="mono now-card__index">0{index + 1}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                  <div className="now-card__foot">
                    <span className="mono">{item.meta}</span>
                    {item.to && <ArrowUpRight size={18} aria-hidden="true" />}
                  </div>
                </>
              );
              return item.to ? (
                <Link
                  key={item.title}
                  to={item.to}
                  className="now-card reveal"
                  style={{ ['--delay' as string]: `${index * 60}ms` }}
                >
                  {inner}
                </Link>
              ) : (
                <article
                  key={item.title}
                  className="now-card now-card--static reveal"
                  style={{ ['--delay' as string]: `${index * 60}ms` }}
                >
                  {inner}
                </article>
              );
            })}
          </div>

          <div className="toolkit reveal">
            <div className="toolkit__head">
              <span className="eyebrow">{tx('The toolkit', '工具箱')}</span>
              <h3>
                {tx('Tools are means,', '工具是手段，')}
                <em>{tx('not identity.', '不是身份。')}</em>
              </h3>
            </div>
            <div className="toolkit__groups">
              {STACK.map((group) => (
                <div className="stack-group" key={group.key}>
                  <span className="mono stack-group__label">{group.label[lang]}</span>
                  <ul>
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Contact ───────────────────────── */}
      <section className="contact-band" id="contact" aria-labelledby="contact-title">
        <div className="contact-band__grid" aria-hidden="true" />
        <div className="container contact">
          <span className="eyebrow reveal">04 / {tx('Say hello', '打個招呼')}</span>
          <div className="contact__main">
            <h2 id="contact-title" className="reveal">
              {tx('Have an idea', '有個念頭')}
              <br />
              <em>{tx('worth building?', '值得做出來？')}</em>
            </h2>
            <div className="contact__side reveal">
              <p>
                {tx(
                  'I’m always up for a thoughtful conversation about AI research, robotics, hardware experiments, or a product with a point of view.',
                  '我很樂意聊聊 AI 研究、機械人、硬件實驗，或任何有鮮明觀點的產品。',
                )}
              </p>
              <a className="contact__email" href="mailto:carson.developer1125@gmail.com">
                <span className="mono">{tx('Write an email', '寫封電郵')}</span>
                <span className="contact__email-address">
                  carson.developer1125@gmail.com
                  <ArrowUpRight size={22} aria-hidden="true" />
                </span>
              </a>
              <div className="contact__socials">
                <a href="https://github.com/dev1virtuoso" target="_blank" rel="noreferrer">
                  <GithubIcon size={17} />
                  GitHub
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a href="https://x.com/dev1virtuoso" target="_blank" rel="noreferrer">
                  <Code2 size={17} aria-hidden="true" />
                  X / Twitter
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a
                  href="https://github.com/dev1virtuoso?tab=repositories"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Layers3 size={17} aria-hidden="true" />
                  {tx('All repositories', '所有倉庫')}
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="container contact__foot">
          <img
            src={profileAssetUrl('avatar.jpg')}
            alt="Carson Wu"
            width="48"
            height="48"
            loading="lazy"
          />
          <span className="mono">
            CARSON WU · HONG KONG · {tx('SOFTWARE AS A CRAFT', '軟件即工藝')}
          </span>
          <a
            className="contact__back-top mono"
            href="#top"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            {tx('Back to top', '回到頂部')} ↑
          </a>
        </div>
      </section>
    </div>
  );
}
