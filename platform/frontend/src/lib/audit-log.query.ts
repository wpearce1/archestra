"use client";

import { useQuery } from "@tanstack/react-query";
import { DEFAULT_TABLE_LIMIT } from "@/consts";
import { fetchAuditLogs } from "./audit-log.api";
import type {
  AuditLogAction,
  AuditLogSortDirection,
  AuditLogsResponse,
} from "./audit-log.types";

export function useAuditLogs({
  startDate,
  endDate,
  search,
  action,
  resourceType,
  limit = DEFAULT_TABLE_LIMIT,
  offset = 0,
  sortBy = "createdAt",
  sortDirection = "desc",
  initialData,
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
  initialData?: AuditLogsResponse;
} = {}) {
  return useQuery({
    queryKey: [
      "auditLogs",
      startDate,
      endDate,
      search,
      action,
      resourceType,
      limit,
      offset,
      sortBy,
      sortDirection,
    ],
    queryFn: () =>
      fetchAuditLogs({
        startDate,
        endDate,
        search,
        action,
        resourceType,
        limit,
        offset,
        sortBy,
        sortDirection,
      }),
    initialData:
      offset === 0 &&
      limit === DEFAULT_TABLE_LIMIT &&
      sortBy === "createdAt" &&
      sortDirection === "desc" &&
      !startDate &&
      !endDate &&
      !search &&
      !action &&
      !resourceType
        ? initialData
        : undefined,
  });
}
