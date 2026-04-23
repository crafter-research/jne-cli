import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { color } from "../lib/ui/color.ts"
import { type SchemaName, schemaNames, schemas } from "../schemas/index.ts"
import { validation } from "../validation/input.ts"
import { options, outputOptions } from "./shared.ts"

export function schemaCommand(): Command {
	const command = new Command("schema")
		.description("Print JSON schema for a JNE command resource")
		.argument("[resource]", `resource: ${schemaNames.join(", ")}`)

	for (const flag of getGlobalFlagDefs()) command.option(flag.flag, flag.description)

	return command.action(
		(resource: string | undefined, raw: Record<string, unknown>, cmd: Command) => {
			const opts = options(cmd, raw)
			if (!resource) {
				const payload = schemaNames.map((name) => ({ resource: name }))
				emit(
					payload,
					{ ...outputOptions(opts), output: opts.json ? "json" : outputOptions(opts).output },
					(items) => {
						process.stdout.write(`${color.bold("Schemas")}\n`)
						for (const item of items) process.stdout.write(`  ${color.accent(item.resource)}\n`)
					},
				)
				return
			}
			if (!schemaNames.includes(resource as SchemaName)) {
				throw validation(`unknown schema: ${resource}. Available: ${schemaNames.join(", ")}`)
			}
			emit(schemas[resource as SchemaName], outputOptions(opts), (schema) => {
				process.stdout.write(`${color.bold(resource)}\n`)
				process.stdout.write(`${color.dim(JSON.stringify(schema, null, 2))}\n`)
			})
			emitNextSteps(
				[{ command: "jne-cli status --json", description: "verify live portal reachability" }],
				outputOptions(opts),
			)
		},
	)
}
