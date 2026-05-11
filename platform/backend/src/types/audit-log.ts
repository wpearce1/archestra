import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { schema } from "@/database";

export const SelectAuditLogSchema = createSelectSchema(schema.auditLogsTable, {
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
}).extend({
  createdAt: z.date(),
});

export const InsertAuditLogSchema = createInsertSchema(schema.auditLogsTable, {
  metadata: z.record(z.string(), z.unknown()).optional(),
}).omit({
  id: true,
  createdAt: true,
});

export type AuditLog = z.infer<typeof SelectAuditLogSchema>;
export type InsertAuditLog = z.infer<typeof InsertAuditLogSchema>;
