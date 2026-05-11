import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import logger from "@/logging";
import { AuditLogModel } from "@/models";
import type { InsertAuditLog } from "@/types";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RETENTION_DAYS = 180;

function getClientIp(headers: Record<string, unknown>, fallbackIp?: string) {
  const forwardedFor = headers["x-forwarded-for"];
  if (typeof forwardedFor === "string" && forwardedFor.length > 0) {
    return forwardedFor.split(",")[0]?.trim();
  }
  const realIp = headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.length > 0) return realIp;
  return fallbackIp;
}

function toAction(method: string) {
  switch (method) {
    case "POST":
      return "create";
    case "PUT":
    case "PATCH":
      return "update";
    case "DELETE":
      return "delete";
    default:
      return method.toLowerCase();
  }
}

function deriveResource(path: string, params: unknown) {
  const [resourceType] = path.replace(/^\/api\//, "").split("/");
  const paramValues =
    params && typeof params === "object" ? Object.values(params) : [];
  const resourceId = paramValues.find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  return {
    resourceType: resourceType || null,
    resourceId: resourceId ?? null,
  };
}

function getRetentionDays() {
  const raw = process.env.ARCHESTRA_AUDIT_LOG_RETENTION_DAYS;
  if (!raw) return DEFAULT_RETENTION_DAYS;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0
    ? parsed
    : DEFAULT_RETENTION_DAYS;
}

async function cleanupOldAuditLogs() {
  const retentionDays = getRetentionDays();
  if (retentionDays === 0) return;

  const cutoff = new Date(Date.now() - retentionDays * CLEANUP_INTERVAL_MS);
  try {
    const deletedCount = await AuditLogModel.deleteOlderThan(cutoff);
    if (deletedCount > 0) {
      logger.info({ deletedCount, retentionDays }, "Deleted old audit logs");
    }
  } catch (error) {
    logger.warn({ error }, "Failed to clean up old audit logs");
  }
}

export const auditLogPlugin: FastifyPluginAsyncZod = async (fastify) => {
  fastify.addHook("onResponse", async (request, reply) => {
    if (!MUTATION_METHODS.has(request.method)) return;
    if (!request.url.startsWith("/api/")) return;
    if (request.url.startsWith("/api/audit-logs")) return;
    if (!request.user?.id || !request.organizationId) return;

    const path = request.url.split("?")[0] ?? request.url;
    const route = request.routeOptions.url;
    const { resourceType, resourceId } = deriveResource(path, request.params);

    const data: InsertAuditLog = {
      organizationId: request.organizationId,
      actorUserId: request.user.id,
      actorName: request.user.name ?? null,
      actorEmail: request.user.email ?? null,
      action: toAction(request.method),
      method: request.method,
      path,
      route: route ?? null,
      statusCode: reply.statusCode,
      resourceType,
      resourceId,
      ipAddress: getClientIp(request.headers, request.ip) ?? null,
      userAgent:
        typeof request.headers["user-agent"] === "string"
          ? request.headers["user-agent"]
          : null,
      metadata: {
        query: request.query,
      },
    };

    AuditLogModel.create(data).catch((error) => {
      logger.warn({ error }, "Failed to persist audit log");
    });
  });

  const interval = setInterval(cleanupOldAuditLogs, CLEANUP_INTERVAL_MS);
  interval.unref?.();
  fastify.addHook("onClose", (_instance, done) => {
    clearInterval(interval);
    done();
  });
};
