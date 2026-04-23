export type ParsedArgs = { _: string[]; [key: string]: unknown }

export function parseArgv(argv: string[] = process.argv.slice(2)): ParsedArgs {
	const result: ParsedArgs = { _: [] }
	let stopped = false

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i]
		if (!arg) continue
		if (stopped) {
			result._.push(arg)
			continue
		}
		if (arg === "--") {
			stopped = true
			continue
		}
		if (arg.startsWith("--")) {
			const eq = arg.indexOf("=")
			if (eq !== -1) {
				result[toCamel(arg.slice(2, eq))] = arg.slice(eq + 1)
				continue
			}
			const key = toCamel(arg.slice(2))
			const next = argv[i + 1]
			if (next && !next.startsWith("-")) {
				result[key] = next
				i++
			} else {
				result[key] = true
			}
			continue
		}
		if (arg.startsWith("-") && arg.length > 1) {
			for (const ch of arg.slice(1)) result[ch] = true
			continue
		}
		result._.push(arg)
	}

	return result
}

function toCamel(value: string): string {
	return value.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
}
