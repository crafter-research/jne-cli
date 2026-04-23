export function pickFields<T extends Record<string, unknown>>(
	value: T,
	fields?: string,
): Partial<T> | T {
	if (!fields) return value
	const keys = fields
		.split(",")
		.map((key) => key.trim())
		.filter(Boolean)
	const selected: Partial<T> = {}
	for (const key of keys) {
		if (key in value) selected[key as keyof T] = value[key as keyof T]
	}
	return selected
}

export function pad(value: unknown, width: number): string {
	const text = String(value ?? "")
	return text.length >= width ? text : `${text}${" ".repeat(width - text.length)}`
}
