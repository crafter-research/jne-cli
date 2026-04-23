import { gradientText } from "../cli/foundation/banner.ts"
import { shouldColor } from "../cli/platform/detect.ts"
import { logo, tagline } from "./ui/logo.ts"

const CYAN = "#2AE1EE"
const BLUE = "#4D58ED"

export function printBanner(version?: string): void {
	if (!process.stdout.isTTY || process.env.NO_COLOR) return
	const lines = logo().split("\n")
	for (const line of lines) {
		process.stdout.write(`${gradientText(line, CYAN, BLUE)}\n`)
	}
	const text = tagline(version)
	process.stdout.write(`\n  ${shouldColor() ? text : text}\n\n`)
}
