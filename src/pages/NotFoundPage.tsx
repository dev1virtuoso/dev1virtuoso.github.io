import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useUi } from '../lib/ui';

export default function NotFoundPage() {
  const { tx } = useUi();
  return (
    <section className="not-found container">
      <span className="eyebrow">404 / {tx('Off the map', '地圖之外')}</span>
      <h1>
        4<em>0</em>4
      </h1>
      <p>
        {tx(
          'This coordinate does not exist — but there are 93 projects just over there.',
          '這個座標不存在——不過那邊有 93 個專案等着你。',
        )}
      </p>
      <div className="not-found__actions">
        <Link to="/" className="btn btn--ghost">
          <ArrowLeft size={17} aria-hidden="true" />
          {tx('Back home', '回到首頁')}
        </Link>
        <Link to="/projects" className="btn btn--primary">
          {tx('Open the project index', '開啟專案索引')}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
