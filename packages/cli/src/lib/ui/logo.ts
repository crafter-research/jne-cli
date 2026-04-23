import { color } from "./color.ts"

const JNE = `
   ██╗███╗   ██╗███████╗
   ██║████╗  ██║██╔════╝
   ██║██╔██╗ ██║█████╗
██ ██║██║╚██╗██║██╔══╝
╚████║██║ ╚████║███████╗
 ╚═══╝╚═╝  ╚═══╝╚══════╝`

export function logo(): string {
	return JNE
}

export function tagline(version?: string): string {
	const prefix = version ? `v${version}  ·  ` : ""
	return color.dim(`${prefix}JNE public electoral data  ·  agent-first`)
}
