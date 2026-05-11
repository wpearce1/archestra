import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import organizationsTable from "./organization";
import usersTable from "./user";

const auditLogsTable = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    actorName: text("actor_name"),
    actorEmail: text("actor_email"),
    action: varchar("action", { length: 32 }).notNull(),
    method: varchar("method", { length: 16 }).notNull(),
    path: text("path").notNull(),
    route: text("route"),
    statusCode: integer("status_code").notNull(),
    resourceType: varchar("resource_type", { length: 128 }),
    resourceId: text("resource_id"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    organizationCreatedAtIdx: index(
      "audit_logs_organization_created_at_idx",
    ).on(table.organizationId, table.createdAt),
    actorCreatedAtIdx: index("audit_logs_actor_created_at_idx").on(
      table.actorUserId,
      table.createdAt,
    ),
    resourceIdx: index("audit_logs_resource_idx").on(
      table.resourceType,
      table.resourceId,
    ),
  }),
);

export default auditLogsTable;
