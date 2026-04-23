import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { color } from "../lib/ui/color.ts"
import type { CandidateRecord } from "../types.ts"
import { validateDni, validateLimit, validateProcess, validation } from "../validation/input.ts"
import { dryMeta, fetchCandidatesByDni, meta, provenance } from "../workflows/plataforma.ts"
import { options, outputOptions, result, withSpinner } from "./shared.ts"

export function candidatosCommand(): Command {
	const group = new Command("candidatos").description("Search public JNE candidate records")
	const search = new Command("search").description(
		"Search candidates by DNI in an electoral process",
	)

	for (const flag of getGlobalFlagDefs()) {
		group.option(flag.flag, flag.description)
		search.option(flag.flag, flag.description)
	}

	search
		.option("--dni <dni>", "candidate DNI, exactly 8 digits")
		.option("--process <id>", "JNE electoral process id, for example 84")
		.option("--limit <n>", "max records to return", "20")
		.action(async (raw: Record<string, unknown>, cmd: Command) => {
			const opts = options<{ dni?: string; process?: string; limit?: string }>(cmd, raw)
			if (!opts.dni) throw validation("candidatos search requires --dni")
			const dni = validateDni(opts.dni)
			const processId = validateProcess(opts.process)
			if (!processId) throw validation("candidatos search requires --process <id>")
			const limit = validateLimit(opts.limit, 20)

			if (opts.dryRun) {
				const payload = result(
					{
						ok: true,
						dryRun: true,
						status: "would-query",
						input: { dni, dniRedacted: `${dni.slice(0, 4)}****`, process: processId, limit },
						count: 0,
						candidates: [],
						provenance: provenance(
							"https://plataformahistorico.jne.gob.pe/PresentacionEstadistica/GetCandidatoDNI",
							"confirmed-json-endpoint",
						),
						meta: dryMeta(
							"https://plataformahistorico.jne.gob.pe/PresentacionEstadistica/GetCandidatoDNI",
						),
					},
					opts.fields,
				)
				emit(payload, outputOptions(opts), renderCandidates)
				return
			}

			const { candidates, http } = await withSpinner(opts, "Searching candidates", () =>
				fetchCandidatesByDni({ dni, processId, timeoutMs: opts.timeoutMs }),
			)
			const rows = candidates.slice(0, limit)
			const payload = result(
				{
					ok: true,
					dryRun: false,
					status: rows.length ? "found" : "not_found",
					input: { dni, dniRedacted: `${dni.slice(0, 4)}****`, process: processId, limit },
					count: rows.length,
					candidates: rows,
					provenance: provenance(http.url, "confirmed-json-endpoint"),
					meta: meta(http),
				},
				opts.fields,
			)
			emit(payload, outputOptions(opts), renderCandidates)
			emitNextSteps(
				[
					{
						command: "jne-cli expedientes get <expediente>",
						description: "inspect candidate expediente",
					},
					{
						command: "jne-cli schema candidatos",
						description: "inspect output shape",
						optional: true,
					},
				],
				outputOptions(opts),
			)
		})

	group.addCommand(search)
	return group
}

function renderCandidates(value: Record<string, unknown>): void {
	const rows = Array.isArray(value.candidates) ? (value.candidates as CandidateRecord[]) : []
	process.stdout.write(`${color.bold("Candidates")} ${color.muted(`(${rows.length})`)}\n`)
	for (const row of rows) {
		process.stdout.write(`\n  ${color.accent(row.fullName)}\n`)
		process.stdout.write(`  DNI: ${color.info(row.dniRedacted ?? "")}\n`)
		process.stdout.write(`  Office: ${row.office ?? ""}\n`)
		process.stdout.write(`  Organization: ${row.organization ?? ""}\n`)
		process.stdout.write(
			`  Geography: ${[row.geography.department, row.geography.province, row.geography.district].filter(Boolean).join(" / ")}\n`,
		)
		process.stdout.write(`  Expediente: ${color.code(row.expedienteCode ?? "")}\n`)
		process.stdout.write(`  Status: ${color.success(row.status ?? "")}\n`)
	}
	if (rows.length === 0) process.stdout.write(`  ${color.muted("No records found")}\n`)
}
