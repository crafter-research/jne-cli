import { AppError } from "./error-map.ts"

export type GlobalFlags = {
	json: boolean
	output: "auto" | "json" | "table" | "ndjson"
	dryRun: boolean
	fields?: string
	source: "auto" | "plataforma" | "votoinformado" | "infogob" | "radar" | "fixture"
	profile?: string
	noInput: boolean
	quiet: boolean
	verbose: boolean
	timeoutMs: number
}

export function parseGlobalFlags(raw: Record<string, unknown> = {}): GlobalFlags {
	return {
		json: Boolean(raw.json ?? process.env.CLI_JSON === "1"),
		output: parseOutput(raw.output),
		dryRun: Boolean(raw.dryRun ?? raw["dry-run"] ?? false),
		fields: typeof raw.fields === "string" ? raw.fields : undefined,
		source: parseSource(raw.source),
		profile: typeof raw.profile === "string" ? raw.profile : undefined,
		noInput: Boolean(raw.noInput ?? raw["no-input"] ?? process.env.CI === "true"),
		quiet: Boolean(raw.quiet ?? raw.q ?? false),
		verbose: Boolean(raw.verbose ?? raw.v ?? false),
		timeoutMs: parseIntOption(raw.timeoutMs ?? raw["timeout-ms"], 15000),
	}
}

export function getGlobalFlagDefs() {
	return [
		{ flag: "--json", description: "emit JSON output for agents" },
		{ flag: "--output <mode>", description: "auto, json, table, or ndjson" },
		{ flag: "--params <json>", description: "canonical JSON input for agents" },
		{ flag: "--dry-run", description: "validate without calling JNE" },
		{ flag: "--fields <list>", description: "comma-separated top-level fields to include" },
		{
			flag: "--source <source>",
			description: "auto, plataforma, votoinformado, infogob, radar, fixture",
		},
		{ flag: "--profile <name>", description: "reserved config profile name" },
		{ flag: "--timeout-ms <n>", description: "request timeout in milliseconds" },
		{ flag: "--no-input", description: "never prompt, fail fast" },
		{ flag: "-q, --quiet", description: "suppress non-essential output" },
		{ flag: "-v, --verbose", description: "verbose output to stderr" },
	] as const
}

function parseOutput(value: unknown): GlobalFlags["output"] {
	if (
		value !== undefined &&
		value !== "json" &&
		value !== "table" &&
		value !== "ndjson" &&
		value !== "auto"
	) {
		throw new AppError("VALIDATION", {
			name: "ValidationError",
			human: `invalid --output "${String(value)}". Try: auto, json, table, or ndjson.`,
			exitCode: 2,
		})
	}
	if (value === "json" || value === "table" || value === "ndjson" || value === "auto") return value
	return "auto"
}

function parseSource(value: unknown): GlobalFlags["source"] {
	if (
		value === "plataforma" ||
		value === "votoinformado" ||
		value === "infogob" ||
		value === "radar" ||
		value === "fixture"
	) {
		return value
	}
	return "auto"
}

function parseIntOption(value: unknown, fallback: number): number {
	const n = typeof value === "string" || typeof value === "number" ? Number(value) : fallback
	return Number.isFinite(n) && n > 0 ? Math.trunc(n) : fallback
}
