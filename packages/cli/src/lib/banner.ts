import { gradientText } from "../cli/foundation/banner.ts"
import { shouldColor } from "../cli/platform/detect.ts"
import { logo, tagline } from "./ui/logo.ts"

const PRIMARY = "#A5211C"
const ACCENT = "#07678D"

export function printBanner(version?: string, force = false): void {
	if (!force && !process.stdout.isTTY) return
	const lines = logo().split("\n")
	for (const line of lines) {
		process.stdout.write(`${gradientText(line, PRIMARY, ACCENT)}\n`)
	}
	const text = tagline(version)
	process.stdout.write(`\n  ${shouldColor() ? text : text}\n\n`)
}
