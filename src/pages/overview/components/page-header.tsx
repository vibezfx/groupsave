import { IconHome } from "@tabler/icons-react";
import { useDataProvider } from "@/lib/data-provider";

export function PageHeader() {
  const { useOverviewStats } = useDataProvider();
  const { data: stats, isLoading } = useOverviewStats();

  const parts: string[] = [];
  if (stats.totalEmployees > 0) {
    parts.push(`${stats.totalEmployees} employee${stats.totalEmployees === 1 ? "" : "s"}`);
    parts.push(`${stats.totalDepartments} department${stats.totalDepartments === 1 ? "" : "s"}`);
    if (stats.newHireCount > 0) {
      parts.push(`${stats.newHireCount} new hire${stats.newHireCount === 1 ? "" : "s"}`);
    }
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <IconHome className="size-6 text-muted-foreground" />
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Overview
        </h1>
      </div>
      {!isLoading && parts.length > 0 && (
        <p className="text-sm text-muted-foreground">{parts.join(" · ")}</p>
      )}
    </div>
  );
}
