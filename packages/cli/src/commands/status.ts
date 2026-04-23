import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { color } from "../lib/ui/color.ts"
import { dryMeta, fetchProcesses, meta, provenance } from "../workflows/plataforma.ts"
import { options, outputOptions, result, withSpinner } from "./shared.ts"

export function statusCommand(): Command {
	const command = new Command("status")
		.alias("whoami")
		.description("Check public JNE portal reachability and endpoint health")

	for (const flag of getGlobalFlagDefs()) command.option(flag.flag, flag.description)

	return command.action(async (raw: Record<string, unknown>, cmd: Command) => {
		const opts = options(cmd, raw)
		if (opts.dryRun) {
			const payload = result(
				{
					ok: true,
					dryRun: true,
					status: "would-query",
					auth: "public-no-auth",
					endpoints: [
						{ method: "GET", path: "/Resoluciones/GetListProcesosCR", purpose: "process list" },
					],
					provenance: provenance(
						"https://plataformahistorico.jne.gob.pe/Resoluciones/GetListProcesosCR",
						"confirmed-json-endpoint",
					),
					meta: dryMeta("https://plataformahistorico.jne.gob.pe/Resoluciones/GetListProcesosCR"),
				},
				opts.fields,
			)
			emit(payload, outputOptions(opts), renderStatus)
			return
		}

		const { processes, http } = await withSpinner(opts, "Checking JNE", () =>
			fetchProcesses(opts.timeoutMs),
		)
		const payload = result(
			{
				ok: true,
				dryRun: false,
				status: "reachable",
				auth: "public-no-auth",
				processCount: processes.length,
				endpoints: [
					{
						method: "GET",
						path: "/Resoluciones/GetListProcesosCR",
						status: http.status,
						contentType: http.headers.get("content-type"),
					},
				],
				provenance: provenance(http.url, "confirmed-json-endpoint"),
				meta: meta(http),
			},
			opts.fields,
		)
		emit(payload, outputOptions(opts), renderStatus)
		emitNextSteps(
			[
				{ command: "jne-cli procesos list", description: "list available election processes" },
				{ command: "jne-cli schema candidatos", description: "inspect candidate output contract" },
			],
			outputOptions(opts),
		)
	})
}

function renderStatus(value: Record<string, unknown>): void {
	process.stdout.write(`${color.bold("JNE status")}\n`)
	process.stdout.write(`  status: ${color.success(String(value.status))}\n`)
	process.stdout.write(`  auth: ${color.info(String(value.auth))}\n`)
	if ("processCount" in value)
		process.stdout.write(`  processes: ${color.accent(String(value.processCount))}\n`)
}
