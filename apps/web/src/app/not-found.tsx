import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full border border-border rounded-md bg-card p-6">
        <EmptyState
          illustration="search"
          title="Page not found"
          description="The requested route does not exist or you may not have access to this resource."
          action={
            <Button size="sm" asChild>
              <Link href="/">Return to Workspace</Link>
            </Button>
          }
        />
      </div>
    </main>
  );
}
