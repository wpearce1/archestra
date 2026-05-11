import { DEFAULT_TABLE_LIMIT } from "@/consts";

export type AuditLog = {
  id: string;
  organizationId: string;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  action: "create" | "update" | "delete" | string;
  method: string;
  path: string;
  route: string | null;
  statusCode: number;
  resourceType: string | null;
  resourceId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
};

export type AuditLogsResponse = {
  data: AuditLog[];
  pagination: {
    currentPage: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export type AuditLogAction = "create" | "update" | "delete";
export type AuditLogSortDirection = "asc" | "desc";

export const emptyAuditLogsResponse = (limit = DEFAULT_TABLE_LIMIT) => ({
  data: [],
  pagination: {
    currentPage: 1,
    limit,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  },
});
