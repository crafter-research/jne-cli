import pc from "picocolors"
import { detectMode, type EmitOptions, type OutputMode, shouldColor } from "../platform/detect.ts"

export { detectMode, type EmitOptions, type OutputMode as Mode, shouldColor }

export function emit<T>(value: T, opts: EmitOptions = {}, humanRender?: (value: T) => void): void {
	const mode = detectMode(opts)

	if (mode === "json") {
		process.stdout.write(`${JSON.stringify(value)}\n`)
		return
	}

	if (mode === "ndjson") {
		if (Array.isArray(value)) {
			for (const item of value) process.stdout.write(`${JSON.stringify(item)}\n`)
		} else {
			process.stdout.write(`${JSON.stringify(value)}\n`)
		}
		return
	}

	if (humanRender) {
		humanRender(value)
		return
	}

	process.stdout.write(`${JSON.stringify(value, null, 2)}\n`)
}

export function note(message: string, opts: EmitOptions = {}): void {
	if (opts.quiet) return
	const mode = detectMode(opts)
	if (mode === "json" || mode === "ndjson") {
		process.stderr.write(`${JSON.stringify({ type: "note", msg: message })}\n`)
		return
	}
	const text = shouldColor() ? pc.dim(message) : message
	process.stderr.write(`${text}\n`)
}

export function reportError(error: unknown, opts: EmitOptions = {}): void {
	const payload =
		error && typeof error === "object" && "toJSON" in error
			? (error as { toJSON: () => unknown }).toJSON()
			: { ok: false, error: error instanceof Error ? error.message : String(error) }
	const mode = detectMode(opts)
	if (mode === "json" || mode === "ndjson") {
		process.stderr.write(`${JSON.stringify({ type: "error", ...asRecord(payload) })}\n`)
		return
	}
	const message =
		payload && typeof payload === "object" && "error" in payload
			? String((payload as { error: unknown }).error)
			: String(payload)
	const prefix = shouldColor() ? pc.red("error") : "error"
	process.stderr.write(`${prefix}: ${message}\n`)
	if (
		payload &&
		typeof payload === "object" &&
		"hint" in payload &&
		(payload as { hint?: string }).hint
	) {
		process.stderr.write(
			`${shouldColor() ? pc.dim("hint") : "hint"}: ${(payload as { hint: string }).hint}\n`,
		)
	}
}

function asRecord(value: unknown): Record<string, unknown> {
	return value && typeof value === "object" ? (value as Record<string, unknown>) : { error: value }
}
