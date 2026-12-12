import { INTEGRATIONS_LIST } from '../mocks/integrationsMock';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function IntegrationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-headline-lg">Social Accounts</h1>
        <p className="text-body-md text-on-surface-variant">Connected publishing channels and CMS connectors.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {INTEGRATIONS_LIST.map((item) => (
          <Card key={item.id} className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-medium text-on-surface">{item.name}</h3>
              <p className="text-body-sm text-on-surface-variant">{item.handle} · {item.note}</p>
            </div>
            <Button variant="secondary" size="sm">
              {item.connected ? 'Connected' : 'Connect'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
