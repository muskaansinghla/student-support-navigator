import { Link } from 'react-router';
import { HelpPanel } from '../../components/HelpNow.jsx';
import { Card, ErrorState, Page, PageHeader, Skeleton } from '../../components/ui.jsx';
import { buttonClass } from '../../lib/styles.js';
import { useLoad } from '../../hooks/useLoad.js';
import { CATEGORIES } from '../../lib/constants.js';
import { fetchResources } from '../../services/requests.js';

/** Self-help guides by category, plus emergency contacts. */
export default function Resources() {
  const { data, loading, error, reload } = useLoad(fetchResources);
  const groups = Object.keys(CATEGORIES)
    .map((category) => ({ category, items: (data ?? []).filter((item) => item.category === category) }))
    .filter((group) => group.items.length);

  return (
    <Page>
      <PageHeader title="Resources" subtitle="Quick guides while you wait, and numbers to call if it can't wait." />

      <Card tone="alert" className="mb-10">
        <h2 className="mb-4 font-semibold text-white">If it can't wait</h2>
        <HelpPanel />
      </Card>

      {loading && <Skeleton />}
      {error && <ErrorState onRetry={reload} />}
      <div className="space-y-10">
        {groups.map(({ category, items }) => (
          <section key={category}>
            <h2 className="mb-4 text-lg font-semibold text-white">{CATEGORIES[category].label}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <Card key={item.id} className="transition hover:-translate-y-0.5">
                  <p className="font-medium text-white">{item.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.summary}</p>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-12 text-center">
        <p className="mb-4 text-slate-400">Didn't find what you need?</p>
        <Link to="/student/new" className={buttonClass()}>
          Ask for support
        </Link>
      </div>
    </Page>
  );
}
