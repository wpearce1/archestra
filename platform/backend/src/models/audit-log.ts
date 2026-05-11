import type { PaginationQuery } from "@shared";
import {
  and,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  lte,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import db, { schema } from "@/database";
import {
  createPaginatedResult,
  type PaginatedResult,
} from "@/database/utils/pagination";
import type { AuditLog, InsertAuditLog, SortingQuery } from "@/types";

function escapeLikePattern(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

function buildSearchCondition(search: string) {
  const pattern = `%${escapeLikePattern(search)}%`;
  return or(
    ilike(schema.auditLogsTable.actorName, pattern),
    ilike(schema.auditLogsTable.actorEmail, pattern),
    ilike(schema.auditLogsTable.action, pattern),
    ilike(schema.auditLogsTable.path, pattern),
    ilike(schema.auditLogsTable.resourceType, pattern),
    ilike(schema.auditLogsTable.resourceId, pattern),
    sql`${schema.auditLogsTable.metadata}::text ILIKE ${pattern}`,
  );
}

class AuditLogModel {
  static async create(data: InsertAuditLog) {
    const [auditLog] = await db
      .insert(schema.auditLogsTable)
      .values(data)
      .returning();

    return auditLog;
  }

  static async findAllPaginated(
    organizationId: string,
    pagination: PaginationQuery,
    sorting?: SortingQuery,
    filters?: {
      startDate?: Date;
      endDate?: Date;
      search?: string;
      actorUserId?: string;
      action?: string;
      resourceType?: string;
    },
  ): Promise<PaginatedResult<AuditLog>> {
    const conditions: SQL[] = [
      eq(schema.auditLogsTable.organizationId, organizationId),
    ];

    if (filters?.startDate) {
      conditions.push(gte(schema.auditLogsTable.createdAt, filters.startDate));
    }
    if (filters?.endDate) {
      conditions.push(lte(schema.auditLogsTable.createdAt, filters.endDate));
    }
    if (filters?.actorUserId) {
      conditions.push(
        eq(schema.auditLogsTable.actorUserId, filters.actorUserId),
      );
    }
    if (filters?.action) {
      conditions.push(eq(schema.auditLogsTable.action, filters.action));
    }
    if (filters?.resourceType) {
      conditions.push(
        eq(schema.auditLogsTable.resourceType, filters.resourceType),
      );
    }
    if (filters?.search) {
      const searchCondition = buildSearchCondition(filters.search);
      if (searchCondition) conditions.push(searchCondition);
    }

    const whereClause = and(...conditions);
    const orderBy =
      sorting?.sortDirection === "asc"
        ? schema.auditLogsTable.createdAt
        : desc(schema.auditLogsTable.createdAt);

    const [data, [{ total }]] = await Promise.all([
      db
        .select(getTableColumns(schema.auditLogsTable))
        .from(schema.auditLogsTable)
        .where(whereClause)
        .orderBy(orderBy)
        .limit(pagination.limit)
        .offset(pagination.offset),
      db
        .select({ total: count() })
        .from(schema.auditLogsTable)
        .where(whereClause),
    ]);

    return createPaginatedResult(data, Number(total), pagination);
  }

  static async deleteOlderThan(cutoff: Date): Promise<number> {
    const deleted = await db
      .delete(schema.auditLogsTable)
      .where(lte(schema.auditLogsTable.createdAt, cutoff))
      .returning({ id: schema.auditLogsTable.id });

    return deleted.length;
  }
}

export default AuditLogModel;
