import { Link } from 'react-router-dom';
import { BLOG_ARTICLES } from '../mocks/blogMock';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Button } from '../components/ui/Button';

export function BlogManagerPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-headline-lg">Blog Manager</h1>
          <p className="text-body-md text-on-surface-variant">Long-form articles and WordPress CMS sync.</p>
        </div>
        <Link to="/studio"><Button>New Article</Button></Link>
      </div>
      <div className="space-y-3">
        {BLOG_ARTICLES.map((art) => (
          <Card key={art.id} className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-medium text-on-surface">{art.title}</h3>
              <p className="text-body-sm text-on-surface-variant">{art.sync} · Updated {art.updatedAt}</p>
            </div>
            <StatusBadge status={art.status} />
          </Card>
        ))}
      </div>
    </div>
  );
}
