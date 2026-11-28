import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

interface PlaceholderPageProps {
  title: string;
  description: string;
  message?: string;
}

export function PlaceholderPage({
  title,
  description,
  message = "Esta sección se conectará a Supabase en las siguientes entregas.",
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <EmptyState
        title="Sección en preparación"
        description={message}
        className="rounded-xl border border-border bg-surface"
      />
    </div>
  );
}
