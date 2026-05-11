import { archestraApiClient as client } from "@shared";
import { DEFAULT_TABLE_LIMIT } from "@/consts";
import { handleApiError } from "@/lib/utils";
import {
  type AuditLogAction,
  type AuditLogSortDirection,
  type AuditLogsResponse,
  emptyAuditLogsResponse,
} from "./audit-log.types";

export async function fetchAuditLogs({
  startDate,
  endDate,
  search,
  action,
  resourceType,
  limit = DEFAULT_TABLE_LIMIT,
  offset = 0,
  sortBy = "createdAt",
  sortDirection = "desc",
  headers,
}: {
  startDate?: string;
  endDate?: string;
  search?: string;
  action?: AuditLogAction;
  resourceType?: string;
  limit?: number;
  offset?: number;
  sortBy?: "createdAt";
  sortDirection?: AuditLogSortDirection;
  headers?: HeadersInit;
} = {}): Promise<AuditLogsResponse> {
  const response = await client.get({
    url: "/api/audit-logs",
    headers,
    query: {
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      ...(search ? { search } : {}),
      ...(action ? { action } : {}),
      ...(resourceType ? { resourceType } : {}),
      limit,
      offset,
      sortBy,
      sortDirection,
    },
  });

  if (response.error) {
    handleApiError({ error: response.error });
    return emptyAuditLogsResponse(limit);
  }

  return (
    (response.data as AuditLogsResponse | undefined) ??
    emptyAuditLogsResponse(limit)
  );
}
