import * as p from "@clack/prompts"
import type { Command } from "commander"
import { type GlobalFlags, parseGlobalFlags } from "../cli/foundation/global-flags.ts"
import { detectMode } from "../cli/platform/detect.ts"
import { pickFields } from "../lib/output.ts"
import { parseParams } from "../validation/input.ts"

export type RuntimeOptions = GlobalFlags & {
	params?: string
}

export function options<T extends Record<string, unknown>>(
	cmd: Command,
	local: Record<string, unknown>,
): RuntimeOptions & T {
	const globals = parseGlobalFlags(cmd.optsWithGlobals<Record<string, unknown>>())
	const params = parseParams<T>(typeof local.params === "string" ? local.params : undefined)
	return { ...globals, ...params, ...local } as RuntimeOptions & T
}

export function outputOptions(opts: RuntimeOptions) {
	const output = opts.output === "table" ? "auto" : opts.output
	return { json: opts.json, output, quiet: opts.quiet }
}

export function result<T extends Record<string, unknown>>(
	value: T,
	fields?: string,
): T | Partial<T> {
	return pickFields(value, fields)
}

export async function withSpinner<T>(
	opts: RuntimeOptions,
	message: string,
	fn: () => Promise<T>,
): Promise<T> {
	if (detectMode(outputOptions(opts)) !== "human" || opts.quiet) return fn()
	const spinner = p.spinner()
	spinner.start(message)
	try {
		const value = await fn()
		spinner.stop("done")
		return value
	} catch (err) {
		spinner.stop("failed")
		throw err
	}
}
