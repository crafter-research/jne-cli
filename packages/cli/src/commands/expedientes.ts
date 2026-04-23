import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { color } from "../lib/ui/color.ts"
import type { ExpedienteRecord } from "../types.ts"
import { validateExpedienteCode } from "../validation/input.ts"
import { dryMeta, fetchExpedienteByCode, meta, provenance } from "../workflows/plataforma.ts"
import { options, outputOptions, result, withSpinner } from "./shared.ts"

export function expedientesCommand(): Command {
	const group = new Command("expedientes").description("Inspect JNE electoral expediente records")
	const get = new Command("get")
		.description("Fetch one expediente by public code")
		.argument("<code>", "public code, for example ERM.2018002685")

	for (const flag of getGlobalFlagDefs()) {
		group.option(flag.flag, flag.description)
		get.option(flag.flag, flag.description)
	}

	get.action(async (codeArg: string, raw: Record<string, unknown>, cmd: Command) => {
		const opts = options(cmd, raw)
		const code = validateExpedienteCode(codeArg)

		if (opts.dryRun) {
			const payload = result(
				{
					ok: true,
					dryRun: true,
					status: "would-query",
					input: { code },
					expediente: null,
					provenance: provenance(
						"https://plataformahistorico.jne.gob.pe/Expediente/BuscandoCodigo",
						"confirmed-json-endpoint",
					),
					meta: dryMeta("https://plataformahistorico.jne.gob.pe/Expediente/BuscandoCodigo"),
				},
				opts.fields,
			)
			emit(payload, outputOptions(opts), renderExpediente)
			return
		}

		const { expediente, http } = await withSpinner(opts, "Fetching expediente", () =>
			fetchExpedienteByCode({ code, timeoutMs: opts.timeoutMs }),
		)
		const payload = result(
			{
				ok: Boolean(expediente),
				dryRun: false,
				status: expediente ? "found" : "not_found",
				input: { code },
				expediente,
				provenance: provenance(http.url, "confirmed-json-endpoint"),
				meta: meta(http),
			},
			opts.fields,
		)
		emit(payload, outputOptions(opts), renderExpediente)
		emitNextSteps(
			[
				{
					command: "jne-cli schema expedientes",
					description: "inspect output shape",
					optional: true,
				},
				{
					command: "jne-cli procesos list --active",
					description: "see active process ids",
					optional: true,
				},
			],
			outputOptions(opts),
		)
	})

	group.addCommand(get)
	return group
}

function renderExpediente(value: Record<string, unknown>): void {
	const expediente = value.expediente as ExpedienteRecord | null | undefined
	if (!expediente) {
		process.stdout.write(`${color.bold("Expediente")}\n  ${color.muted("No record found")}\n`)
		return
	}
	process.stdout.write(`${color.bold("Expediente")} ${color.accent(expediente.expedienteCode)}\n`)
	process.stdout.write(`  Type: ${expediente.type ?? ""}\n`)
	process.stdout.write(`  Matter: ${expediente.matter ?? ""}\n`)
	process.stdout.write(
		`  Status: ${color.success(expediente.status ?? expediente.jneStatus ?? "")}\n`,
	)
	process.stdout.write(`  Received: ${expediente.receivedAt ?? ""}\n`)
	process.stdout.write(`  Documents: ${color.info(String(expediente.documents.length))}\n`)
	process.stdout.write(`  Candidates: ${color.info(String(expediente.candidates.length))}\n`)
}
