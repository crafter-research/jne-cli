import { shouldColor } from "../platform/detect.ts"

export function gradientText(text: string, fromHex: string, toHex: string): string {
	if (!shouldColor()) return text
	const from = hexToRgb(fromHex)
	const to = hexToRgb(toHex)
	const chars = [...text]
	return chars
		.map((char, index) => {
			const t = chars.length <= 1 ? 0 : index / (chars.length - 1)
			const r = Math.round(from.r + (to.r - from.r) * t)
			const g = Math.round(from.g + (to.g - from.g) * t)
			const b = Math.round(from.b + (to.b - from.b) * t)
			return `\x1b[38;2;${r};${g};${b}m${char}\x1b[0m`
		})
		.join("")
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
	const h = hex.replace("#", "")
	return {
		r: Number.parseInt(h.slice(0, 2), 16),
		g: Number.parseInt(h.slice(2, 4), 16),
		b: Number.parseInt(h.slice(4, 6), 16),
	}
}
