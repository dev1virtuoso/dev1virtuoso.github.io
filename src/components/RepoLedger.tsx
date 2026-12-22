import { ArrowUpRight, CheckCircle2, Filter } from 'lucide-react';
import { formatUpdated, repoUrl, repos, type Repo } from '../data';
import { useUi } from '../lib/ui';

export function RepoLedger({ onSelect }: { onSelect: (repoName: string) => void }) {
  const { lang, tx } = useUi();

  return (
    <section id="ledger" className="ledger container" aria-labelledby="ledger-title">
      <div className="ledger__intro">
        <div>
          <span className="eyebrow">{tx('03 / Source ledger', '03 / 來源總表')}</span>
          <h2 id="ledger-title">
            {tx('Every repository,', '每個倉庫，')}
            <em>{tx('accounted for.', '都有紀錄。')}</em>
          </h2>
        </div>
        <div className="ledger__copy">
          <p>
            {tx(
              'All 31 public repositories are listed below. A project is a distinct folder, standalone artifact or design concept. Legacy mirrors, vendored sample snapshots, profile repos and repeated K.R.I.S.T.Y. versions are not double-counted.',
              '以下列出全部 31 個公開倉庫。一個「專案」是一條獨立的資料夾、作品或設計構思；歷史鏡像、匯入的範例快照、個人檔案倉庫及重複的 K.R.I.S.T.Y. 版本不會重複計算。',
            )}
          </p>
          <p className="ledger__tip">
            <Filter size={14} aria-hidden="true" />
            {tx(
              'Select a repository name to filter the index above.',
              '點選倉庫名稱，可篩選上方的專案索引。',
            )}
          </p>
        </div>
      </div>

      <div className="ledger__table-wrap">
        <table className="ledger-table">
          <thead>
            <tr>
              <th scope="col">{tx('Repository', '倉庫')}</th>
              <th scope="col">{tx('What it is / how it is counted', '內容與計算方式')}</th>
              <th scope="col" className="ledger-table__num">
                {tx('Works', '作品')}
              </th>
              <th scope="col">{tx('Language', '語言')}</th>
              <th scope="col">{tx('Updated', '更新')}</th>
              <th scope="col">
                <span className="sr-only">{tx('Open on GitHub', '在 GitHub 開啟')}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {repos.map((repo: Repo) => {
              const hasWorks = repo.projectCount > 0;
              return (
                <tr key={repo.name} className={repo.fork ? 'is-fork' : ''}>
                  <td className="ledger-table__repo" data-label={tx('Repository', '倉庫')}>
                    {hasWorks ? (
                      <button
                        type="button"
                        className="repo-filter-button"
                        onClick={() => onSelect(repo.name)}
                        title={tx('Filter projects by this repository', '以這個倉庫篩選專案')}
                      >
                        {repo.name}
                      </button>
                    ) : (
                      <span className="repo-name-static">{repo.name}</span>
                    )}
                    <span className="repo-flags">
                      {repo.fork ? (
                        <span className="mini-flag mini-flag--fork">{tx('Fork', 'Fork')}</span>
                      ) : (
                        <span className="mini-flag mini-flag--orig">{tx('Original', '原創')}</span>
                      )}
                      {repo.archived && (
                        <span className="mini-flag mini-flag--muted">{tx('Archived', '已封存')}</span>
                      )}
                    </span>
                  </td>
                  <td className="ledger-table__role" data-label={tx('Role', '內容')}>
                    <strong>{repo.role[lang]}</strong>
                    <span>{repo.coverage[lang]}</span>
                  </td>
                  <td className="ledger-table__num" data-label={tx('Works', '作品')}>
                    {hasWorks ? (
                      <span className="ledger-count">{repo.projectCount}</span>
                    ) : (
                      <span className="ledger-count ledger-count--zero">—</span>
                    )}
                  </td>
                  <td className="ledger-table__meta" data-label={tx('Language', '語言')}>
                    {repo.language ?? '—'}
                  </td>
                  <td className="ledger-table__meta ledger-table__date" data-label={tx('Updated', '更新')}>
                    {formatUpdated(repo.updated, lang)}
                  </td>
                  <td className="ledger-table__link">
                    <a
                      href={repoUrl(repo.name)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${repo.name} — GitHub`}
                    >
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="ledger__total">
        <CheckCircle2 size={18} aria-hidden="true" />
        <span>
          {tx(
            '31 repositories checked · 24 contain indexed works · 7 are infrastructure, archives or empty scaffolds.',
            '已核對 31 個倉庫 · 24 個包含已索引作品 · 7 個屬基礎設施、存檔或空白腳手架。',
          )}
        </span>
      </div>
    </section>
  );
}
