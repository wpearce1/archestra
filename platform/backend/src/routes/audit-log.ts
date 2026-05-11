import {
  createPaginatedResponseSchema,
  PaginationQuerySchema,
  RouteId,
} from "@shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { hasPermission } from "@/auth";
import { AuditLogModel } from "@/models";
import {
  ApiError,
  constructResponseSchema,
  createSortingQuerySchema,
  SelectAuditLogSchema,
} from "@/types";

const auditLogRoutes: FastifyPluginAsyncZod = async (fastify) => {
  fastify.get(
    "/api/audit-logs",
    {
      schema: {
        operationId: RouteId.GetAuditLogs,
        description: "Get organization audit logs with pagination and sorting",
        tags: ["Audit Log"],
        querystring: z
          .object({
            startDate: z.string().datetime().optional(),
            endDate: z.string().datetime().optional(),
            search: z.string().optional(),
            actorUserId: z.string().optional(),
            action: z.enum(["create", "update", "delete"]).optional(),
            resourceType: z.string().optional(),
          })
          .merge(PaginationQuerySchema)
          .merge(createSortingQuerySchema(["createdAt"] as const)),
        response: constructResponseSchema(
          createPaginatedResponseSchema(SelectAuditLogSchema),
        ),
      },
    },
    async (
      {
        query: {
          startDate,
          endDate,
          search,
          actorUserId,
          action,
          resourceType,
          limit,
          offset,
          sortBy,
          sortDirection,
        },
        organizationId,
        headers,
      },
      reply,
    ) => {
      const { success } = await hasPermission({ auditLog: ["read"] }, headers);
      if (!success) throw new ApiError(403, "Forbidden");

      return reply.send(
        await AuditLogModel.findAllPaginated(
          organizationId,
          { limit, offset },
          { sortBy, sortDirection },
          {
            startDate: startDate ? new Date(startDate) : undefined,
            endDate: endDate ? new Date(endDate) : undefined,
            search: search || undefined,
            actorUserId,
            action,
            resourceType: resourceType || undefined,
          },
        ),
      );
    },
  );
};

export default auditLogRoutes;
