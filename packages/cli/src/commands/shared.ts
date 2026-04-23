import * as p from "@clack/prompts"
import type { Command } from "commander"
import { type GlobalFlags, parseGlobalFlags } from "../cli/foundation/global-flags.ts"
import { detectMode, type EmitOptions } from "../cli/platform/detect.ts"
import { pickFields } from "../lib/output.ts"
import { parseParams } from "../validation/input.ts"

export type RuntimeOptions = GlobalFlags & {
	params?: string
}

export function options<T extends Record<string, unknown>>(
	cmd: Command,
	local: Record<string, unknown>,
): RuntimeOptions & T {
	const rawGlobals = cmd.optsWithGlobals<Record<string, unknown>>()
	const globals = parseGlobalFlags(rawGlobals)
	const paramsValue =
		typeof local.params === "string"
			? local.params
			: typeof rawGlobals.params === "string"
				? rawGlobals.params
				: undefined
	const params = parseParams<T>(paramsValue)
	return { ...globals, ...params, ...defined(local, cmd) } as RuntimeOptions & T
}

export function outputOptions(opts: RuntimeOptions): EmitOptions {
	const output: EmitOptions["output"] = opts.output === "table" ? "human" : opts.output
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
	if (detectMode(outputOptions(opts)) !== "human" || opts.quiet || !process.stdout.isTTY)
		return fn()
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

function defined(value: Record<string, unknown>, cmd: Command): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(value).filter(
			([key, item]) => item !== undefined && cmd.getOptionValueSource(key) !== "default",
		),
	)
}
