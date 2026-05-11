import type { ErrorExtended } from "@shared";

import { ServerErrorFallback } from "@/components/error-fallback";
import { DEFAULT_TABLE_LIMIT } from "@/consts";
import { fetchAuditLogs } from "@/lib/audit-log.api";
import {
  type AuditLogsResponse,
  emptyAuditLogsResponse,
} from "@/lib/audit-log.types";
import { getServerApiHeaders } from "@/lib/utils/server";
import AuditLogsPage from "./page.client";

export const dynamic = "force-dynamic";

export default async function AuditLogsPageServer() {
  let initialData: {
    auditLogs: AuditLogsResponse;
  } = {
    auditLogs: emptyAuditLogsResponse(DEFAULT_TABLE_LIMIT),
  };

  try {
    const headers = await getServerApiHeaders();
    initialData = {
      auditLogs: await fetchAuditLogs({
        headers,
        limit: DEFAULT_TABLE_LIMIT,
        offset: 0,
        sortBy: "createdAt",
        sortDirection: "desc",
      }),
    };
  } catch (error) {
    return <ServerErrorFallback error={error as ErrorExtended} />;
  }

  return <AuditLogsPage initialData={initialData} />;
}
