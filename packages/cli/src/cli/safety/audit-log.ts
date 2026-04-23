export type AuditEntry = {
	ts: string
	cmd: string
	trust: "read-only"
	source: string
	status: string
	count?: number
	storedPayload: false
}

export function auditEntry(entry: Omit<AuditEntry, "ts" | "storedPayload">): AuditEntry {
	return { ts: new Date().toISOString(), storedPayload: false, ...entry }
}
