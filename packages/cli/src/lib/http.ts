import { AppError, fromHttp } from "../cli/foundation/error-map.ts"

const BASE_URL = "https://plataformahistorico.jne.gob.pe"
const USER_AGENT =
	"@crafter/jne-cli/0.1.0 (+https://github.com/crafter-station/jne-cli; contact: legal@crafter.run)"
const RETRY_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504])
const hostDelays = new Map<string, number>()

export type JneHttpResponse<T> = {
	data: T
	status: number
	headers: Headers
	durationMs: number
	url: string
}

export async function getJson<T>(path: string, timeoutMs: number): Promise<JneHttpResponse<T>> {
	return requestJson<T>("GET", path, undefined, timeoutMs)
}

export async function postJson<T>(
	path: string,
	body: Record<string, unknown>,
	timeoutMs: number,
): Promise<JneHttpResponse<T>> {
	return requestJson<T>("POST", path, body, timeoutMs)
}

export function rateLimitInfo(headers: Headers) {
	return {
		policy: "host: 1 request / 1500ms, concurrency 1, exponential backoff on 429/5xx",
		remaining: headers.get("x-ratelimit-remaining"),
		resetAt: headers.get("x-ratelimit-reset"),
	}
}

async function requestJson<T>(
	method: "GET" | "POST",
	path: string,
	body: Record<string, unknown> | undefined,
	timeoutMs: number,
): Promise<JneHttpResponse<T>> {
	const url = path.startsWith("http") ? path : `${BASE_URL}${path}`
	const host = new URL(url).host
	let lastError: unknown

	for (let attempt = 0; attempt < 4; attempt++) {
		await waitForHost(host, attempt === 0 ? 1500 : 1000 * 2 ** attempt)
		const start = Date.now()
		const controller = new AbortController()
		const timer = setTimeout(() => controller.abort(), timeoutMs)
		try {
			const response = await fetch(url, {
				method,
				headers: {
					"content-type": "application/json;charset=UTF-8",
					accept: "application/json, text/plain, */*",
					"user-agent": USER_AGENT,
				},
				body: body ? JSON.stringify(body) : undefined,
				signal: controller.signal,
			})
			const text = await response.text()
			clearTimeout(timer)

			if (!response.ok) {
				if (RETRY_STATUSES.has(response.status) && attempt < 3) {
					lastError = fromHttp(
						response.status,
						text,
						{ 429: "RATE_LIMIT", 503: "UNAVAILABLE" },
						ERRORS,
					)
					continue
				}
				throw fromHttp(response.status, text, { 429: "RATE_LIMIT", 503: "UNAVAILABLE" }, ERRORS)
			}

			detectBlocked(text)
			return {
				data: text ? (JSON.parse(text) as T) : (null as T),
				status: response.status,
				headers: response.headers,
				durationMs: Date.now() - start,
				url,
			}
		} catch (err) {
			clearTimeout(timer)
			lastError = err
			if (attempt >= 3 || err instanceof AppError) throw err
			await sleep(250 + Math.floor(Math.random() * 250))
		}
	}

	throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

async function waitForHost(host: string, delayMs: number): Promise<void> {
	const now = Date.now()
	const next = hostDelays.get(host) ?? 0
	if (next > now) await sleep(next - now)
	hostDelays.set(host, Date.now() + delayMs)
}

function detectBlocked(text: string): void {
	const lower = text.toLowerCase()
	if (
		lower.includes("_incapsula_resource") ||
		lower.includes("captcha") ||
		lower.includes("access denied")
	) {
		throw new AppError("BLOCKED", {
			name: "BlockedSource",
			human: "JNE returned a bot challenge or access-denied page",
			hint: "Stop automation and rerun recon manually. Do not bypass CAPTCHA or Incapsula.",
			exitCode: 5,
		})
	}
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms))
}

const ERRORS = {
	RATE_LIMIT: {
		name: "RateLimit",
		human: "JNE rate limited the request",
		hint: "Wait before retrying. The CLI already uses conservative host delays.",
		exitCode: 4,
	},
	UNAVAILABLE: {
		name: "SourceUnavailable",
		human: "JNE source is temporarily unavailable",
		hint: "Retry later or use --dry-run to validate command shape.",
		exitCode: 5,
	},
} as const
