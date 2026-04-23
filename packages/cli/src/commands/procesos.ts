import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { pad } from "../lib/output.ts"
import { color } from "../lib/ui/color.ts"
import type { JneProcess } from "../types.ts"
import { validateLimit } from "../validation/input.ts"
import { dryMeta, fetchProcesses, meta, provenance } from "../workflows/plataforma.ts"
import { options, outputOptions, result, withSpinner } from "./shared.ts"

export function procesosCommand(): Command {
	const group = new Command("procesos").description("Read JNE electoral process metadata")
	const list = new Command("list").description("List public JNE electoral processes")

	for (const flag of getGlobalFlagDefs()) {
		group.option(flag.flag, flag.description)
		list.option(flag.flag, flag.description)
	}

	list
		.option("--limit <n>", "max processes to return", "20")
		.option("--active", "only active processes")
		.action(async (raw: Record<string, unknown>, cmd: Command) => {
			const opts = options<{ limit?: string; active?: boolean }>(cmd, raw)
			const limit = validateLimit(opts.limit, 20)

			if (opts.dryRun) {
				const payload = result(
					{
						ok: true,
						dryRun: true,
						status: "would-query",
						input: { limit, active: Boolean(opts.active) },
						count: 0,
						processes: [],
						provenance: provenance(
							"https://plataformahistorico.jne.gob.pe/Resoluciones/GetListProcesosCR",
							"confirmed-json-endpoint",
						),
						meta: dryMeta("https://plataformahistorico.jne.gob.pe/Resoluciones/GetListProcesosCR"),
					},
					opts.fields,
				)
				emit(payload, outputOptions(opts), renderProcesses)
				return
			}

			const { processes, http } = await withSpinner(opts, "Fetching processes", () =>
				fetchProcesses(opts.timeoutMs),
			)
			const filtered = processes
				.filter((item) => !opts.active || item.status.toUpperCase().includes("ACTIVO"))
				.slice(0, limit)
			const payload = result(
				{
					ok: true,
					dryRun: false,
					status: filtered.length ? "found" : "not_found",
					input: { limit, active: Boolean(opts.active) },
					count: filtered.length,
					processes: filtered,
					provenance: provenance(http.url, "confirmed-json-endpoint"),
					meta: meta(http),
				},
				opts.fields,
			)
			emit(payload, outputOptions(opts), renderProcesses)
			emitNextSteps(
				[
					{
						command: "jne-cli candidatos search --dni <dni> --process <id>",
						description: "search candidates in one process",
					},
				],
				outputOptions(opts),
			)
		})

	group.addCommand(list)
	return group
}

function renderProcesses(value: Record<string, unknown>): void {
	const processes = Array.isArray(value.processes) ? (value.processes as JneProcess[]) : []
	process.stdout.write(`${color.bold("JNE processes")} ${color.muted(`(${processes.length})`)}\n`)
	process.stdout.write(
		`  ${color.dim(pad("ID", 5))} ${color.dim(pad("SIGLA", 12))} ${color.dim(pad("STATUS", 14))} NAME\n`,
	)
	for (const item of processes) {
		process.stdout.write(
			`  ${color.accent(pad(item.processId, 5))} ${pad(item.sigla, 12)} ${color.info(pad(item.status, 14))} ${item.name}\n`,
		)
	}
}
