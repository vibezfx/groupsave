import { useDataProvider } from "@/lib/data-provider";
import { PageHeader } from "./components/page-header";
import { RecentHires } from "./components/recent-hires";
import { BirthdayCallout } from "./components/birthday-callout";
import { Blankslate } from "./components/blankslate";

export default function Overview() {
  const { useOverviewStats } = useDataProvider();
  const { data: stats, isLoading } = useOverviewStats();

  const isEmpty = !isLoading && stats.totalEmployees === 0;

  return (
    <main className="flex-1 overflow-auto p-6">
      <div className="mx-auto max-w-5xl space-y-6 py-2">
        <PageHeader />
        {isEmpty ? (
          <Blankslate />
        ) : (
          <>
            <RecentHires />
            <BirthdayCallout />
          </>
        )}
      </div>
    </main>
  );
}
