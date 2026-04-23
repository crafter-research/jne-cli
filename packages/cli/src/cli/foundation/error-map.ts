export type ErrorEntry = {
	name: string
	human: string
	hint?: string
	exitCode?: number
}

export type ErrorMap = Record<string, ErrorEntry>

export class AppError extends Error {
	code: string
	human: string
	hint?: string
	exitCode: number

	constructor(code: string, entry: ErrorEntry, cause?: unknown) {
		super(entry.human)
		this.name = entry.name
		this.code = code
		this.human = entry.human
		this.hint = entry.hint
		this.exitCode = entry.exitCode ?? 1
		if (cause) this.cause = cause
	}

	toJSON() {
		return {
			ok: false,
			code: this.code,
			name: this.name,
			error: this.human,
			hint: this.hint,
		}
	}
}

export function mapError(err: unknown, errors: ErrorMap): AppError {
	if (err instanceof AppError) return err
	const code = extractCode(err)
	if (code && errors[code]) return new AppError(code, errors[code], err)
	const message = err instanceof Error ? err.message : String(err)
	return new AppError("UNKNOWN", { name: "UnknownError", human: message, exitCode: 1 }, err)
}

export function fromHttp(
	status: number,
	body: string,
	statusMap: Record<number, string>,
	errors: ErrorMap,
): AppError {
	const mappedCode = statusMap[status]
	if (mappedCode && errors[mappedCode]) return new AppError(mappedCode, errors[mappedCode])
	return new AppError("HTTP_ERROR", {
		name: "HttpError",
		human: `HTTP ${status}`,
		hint: body.slice(0, 160) || undefined,
		exitCode: status === 429 ? 4 : 1,
	})
}

function extractCode(err: unknown): string | null {
	if (!err || typeof err !== "object") return null
	const obj = err as Record<string, unknown>
	const candidate = obj.code ?? obj.status ?? obj.statusCode
	return candidate === undefined || candidate === null ? null : String(candidate)
}
