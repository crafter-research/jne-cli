import { AppError } from "../cli/foundation/error-map.ts"

export function validateDni(value: string): string {
	const dni = value.trim()
	if (!/^\d{8}$/.test(dni)) {
		throw validation("DNI must be exactly 8 digits")
	}
	if (/^(\d)\1{7}$/.test(dni)) {
		throw validation("DNI cannot be a repeated digit placeholder")
	}
	if (dni === "12345678" || dni === "87654321") {
		throw validation("DNI placeholder values are rejected")
	}
	return dni
}

export function validateText(value: string, label: string, min = 3, max = 120): string {
	const text = value.trim()
	if (text.length < min) throw validation(`${label} must have at least ${min} characters`)
	if (text.length > max) throw validation(`${label} must have at most ${max} characters`)
	if (/[<>{}[\]\\]/.test(text) || /%[0-9a-f]{2}/i.test(text)) {
		throw validation(`${label} contains invalid characters`)
	}
	return text.toUpperCase()
}

export function validateProcess(value: string | number | undefined): number | undefined {
	if (value === undefined || value === "") return undefined
	const id = Number(value)
	if (!Number.isInteger(id) || id <= 0 || id > 9999)
		throw validation("process must be a positive numeric JNE id")
	return id
}

export function validateLimit(value: string | number | undefined, fallback = 20): number {
	const limit = value === undefined || value === "" ? fallback : Number(value)
	if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
		throw validation("limit must be an integer from 1 to 100")
	}
	return limit
}

export function validateUbigeo(value: string | undefined): string | undefined {
	if (!value) return undefined
	const ubigeo = value.trim()
	if (!/^\d{2}(\d{2})?(\d{2})?$/.test(ubigeo)) {
		throw validation("ubigeo must have 2, 4, or 6 digits")
	}
	return ubigeo.padEnd(6, "0")
}

export function validateExpedienteCode(value: string): string {
	const code = value.trim().toUpperCase()
	if (!/^[A-Z]{2,8}\.?\d{4,12}$/.test(code)) {
		throw validation("expediente code must look like ERM.2018002685")
	}
	return code
}

export function parseParams<T extends Record<string, unknown>>(value: string | undefined): T {
	if (!value) return {} as T
	try {
		const parsed = JSON.parse(value)
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
			throw new Error("params must be an object")
		}
		return parsed as T
	} catch (err) {
		throw validation(`invalid --params JSON: ${err instanceof Error ? err.message : String(err)}`)
	}
}

export function validation(message: string): AppError {
	return new AppError("VALIDATION", {
		name: "ValidationError",
		human: message,
		exitCode: 2,
	})
}
