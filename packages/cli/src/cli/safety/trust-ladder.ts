export type TrustLevel = "read-only" | "mutation" | "destructive"

export function assertReadOnly(level: TrustLevel): void {
	if (level !== "read-only") {
		throw new Error("jne-cli v0.1.0 only supports read-only operations")
	}
}
