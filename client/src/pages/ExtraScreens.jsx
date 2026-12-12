import { Card } from '../components/ui/Card';

export function AiUsagePage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-headline-lg">AI Usage Log</h1>
      <Card className="text-body-md text-on-surface-variant">
        All AI generation calls and token costs will appear here once AI Studio is wired.
      </Card>
    </div>
  );
}

export function CommentsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-headline-lg">Comment Replies</h1>
      <Card className="text-body-md text-on-surface-variant">
        Unified social inbox and AI-assisted comment replies.
      </Card>
    </div>
  );
}

export function AbResultsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-headline-lg">A/B Test Results</h1>
      <Card className="text-body-md text-on-surface-variant">
        Variant performance comparison across headlines and hooks.
      </Card>
    </div>
  );
}
