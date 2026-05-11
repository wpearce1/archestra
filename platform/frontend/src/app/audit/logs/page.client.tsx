"use client";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { ChevronDown, ChevronUp } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { SearchInput } from "@/components/search-input";
import { TableFilters } from "@/components/table-filters";
import { TruncatedText } from "@/components/truncated-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { DateTimeRangePicker } from "@/components/ui/date-time-range-picker";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { DEFAULT_TABLE_LIMIT } from "@/consts";
import { useAuditLogs } from "@/lib/audit-log.query";
import type {
  AuditLog,
  AuditLogSortDirection,
  AuditLogsResponse,
} from "@/lib/audit-log.types";
import { useDateTimeRangePicker } from "@/lib/hooks/use-date-time-range-picker";
import { formatDate } from "@/lib/utils";
import { ErrorBoundary } from "../../_parts/error-boundary";

type AuditLogData = AuditLog;

function SortIcon({ isSorted }: { isSorted: AuditLogSortDirection | false }) {
  const upArrow = <ChevronUp className="h-3 w-3" />;
  const downArrow = <ChevronDown className="h-3 w-3" />;
  if (isSorted === "asc") return upArrow;
  if (isSorted === "desc") return downArrow;
  return (
    <div className="text-muted-foreground/50 flex flex-col items-center">
      {upArrow}
      <span className="mt-[-4px]">{downArrow}</span>
    </div>
  );
}

function actionVariant(action: string) {
  switch (action) {
    case "delete":
      return "destructive";
    case "update":
      return "secondary";
    default:
      return "default";
  }
}

export default function AuditLogsPage({
  initialData,
}: {
  initialData?: {
    auditLogs: AuditLogsResponse;
  };
}) {
  return (
    <ErrorBoundary>
      <AuditLogsTable initialData={initialData} />
    </ErrorBoundary>
  );
}

function AuditLogsTable({
  initialData,
}: {
  initialData?: {
    auditLogs: AuditLogsResponse;
  };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const startDateFromUrl = searchParams.get("startDate");
  const endDateFromUrl = searchParams.get("endDate");
  const searchFromUrl = searchParams.get("search");
  const actionFromUrl = searchParams.get("action") || "all";

  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: DEFAULT_TABLE_LIMIT,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const dateTimePicker = useDateTimeRangePicker({
    startDateFromUrl,
    endDateFromUrl,
    onDateRangeChange: useCallback(
      ({ startDate, endDate }) => {
        setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        updateUrlParams({ startDate, endDate });
      },
      [updateUrlParams],
    ),
  });

  const sortDirection = sorting[0]?.desc ? "desc" : "asc";
  const apiSortBy = sorting[0]?.id === "createdAt" ? "createdAt" : undefined;

  const { data: auditLogsResponse, isFetching } = useAuditLogs({
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
    sortBy: apiSortBy,
    sortDirection,
    startDate: dateTimePicker.startDateParam,
    endDate: dateTimePicker.endDateParam,
    search: searchFromUrl || undefined,
    action:
      actionFromUrl === "create" ||
      actionFromUrl === "update" ||
      actionFromUrl === "delete"
        ? actionFromUrl
        : undefined,
    initialData: initialData?.auditLogs,
  });

  const auditLogs = auditLogsResponse?.data ?? [];
  const paginationMeta = auditLogsResponse?.pagination;

  const columns: ColumnDef<AuditLogData>[] = [
    {
      id: "createdAt",
      header: ({ column }) => (
        <Button
          variant="ghost"
          className="h-auto !p-0 font-medium hover:bg-transparent"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Date
          <SortIcon isSorted={column.getIsSorted()} />
        </Button>
      ),
      cell: ({ row }) => (
        <div className="font-mono text-xs">
          {formatDate({ date: row.original.createdAt })}
        </div>
      ),
    },
    {
      id: "actor",
      header: "Actor",
      accessorFn: (row) => row.actorName || row.actorEmail || "Unknown",
      cell: ({ row }) => (
        <div className="min-w-[160px]">
          <div className="font-medium">
            {row.original.actorName || row.original.actorEmail || "Unknown"}
          </div>
          {row.original.actorName && row.original.actorEmail ? (
            <div className="text-muted-foreground text-xs">
              {row.original.actorEmail}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: "action",
      header: "Action",
      cell: ({ row }) => (
        <Badge variant={actionVariant(row.original.action)} className="text-xs">
          {row.original.action}
        </Badge>
      ),
    },
    {
      id: "resource",
      header: "Resource",
      cell: ({ row }) => (
        <div className="min-w-[160px]">
          <div className="font-medium">
            {row.original.resourceType || "API request"}
          </div>
          {row.original.resourceId ? (
            <div className="text-muted-foreground font-mono text-xs">
              {row.original.resourceId}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: "path",
      header: "Path",
      cell: ({ row }) => (
        <div className="max-w-[360px] font-mono text-xs">
          <TruncatedText message={row.original.path} />
        </div>
      ),
    },
    {
      id: "statusCode",
      header: "Status",
      cell: ({ row }) => (
        <Badge
          variant={row.original.statusCode >= 400 ? "destructive" : "outline"}
          className="text-xs"
        >
          {row.original.statusCode}
        </Badge>
      ),
    },
    {
      id: "ipAddress",
      header: "IP address",
      cell: ({ row }) => (
        <span className="font-mono text-xs">
          {row.original.ipAddress || "—"}
        </span>
      ),
    },
  ];

  const hasFilters =
    dateTimePicker.startDate !== undefined ||
    !!searchFromUrl ||
    actionFromUrl !== "all";

  const clearFilters = useCallback(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    dateTimePicker.clearDateRange();
    updateUrlParams({
      startDate: null,
      endDate: null,
      search: null,
      action: null,
      page: "1",
    });
  }, [dateTimePicker, updateUrlParams]);

  return (
    <div className="space-y-4">
      <TableFilters>
        <SearchInput
          objectNamePlural="audit logs"
          searchFields={["actor", "action", "resource", "path"]}
          paramName="search"
        />
        <SearchableSelect
          value={actionFromUrl}
          onValueChange={(value) => {
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            updateUrlParams({ action: value === "all" ? null : value });
          }}
          placeholder="Filter by action"
          items={[
            { value: "all", label: "All actions" },
            { value: "create", label: "Create" },
            { value: "update", label: "Update" },
            { value: "delete", label: "Delete" },
          ]}
          className="w-[180px]"
        />
        <DateTimeRangePicker
          startDate={dateTimePicker.startDate}
          endDate={dateTimePicker.endDate}
          isDialogOpen={dateTimePicker.isDateDialogOpen}
          tempStartDate={dateTimePicker.tempStartDate}
          tempEndDate={dateTimePicker.tempEndDate}
          displayText={dateTimePicker.getDateRangeDisplay()}
          onDialogOpenChange={dateTimePicker.setIsDateDialogOpen}
          onTempStartDateChange={dateTimePicker.setTempStartDate}
          onTempEndDateChange={dateTimePicker.setTempEndDate}
          onOpenDialog={dateTimePicker.openDateDialog}
          onApply={dateTimePicker.handleApplyDateRange}
        />
      </TableFilters>

      <DataTable
        columns={columns}
        data={auditLogs}
        hideSelectedCount
        pagination={
          paginationMeta
            ? {
                pageIndex: pagination.pageIndex,
                pageSize: pagination.pageSize,
                total: paginationMeta.total,
              }
            : undefined
        }
        manualPagination
        onPaginationChange={setPagination}
        manualSorting
        sorting={sorting}
        onSortingChange={setSorting}
        isLoading={isFetching}
        hasActiveFilters={hasFilters}
        emptyMessage="No audit logs found. Authenticated API mutations will appear here."
        filteredEmptyMessage="No audit logs match your filters. Try adjusting your search."
        onClearFilters={clearFilters}
      />
    </div>
  );
}
