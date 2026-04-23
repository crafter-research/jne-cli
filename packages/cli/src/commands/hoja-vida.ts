import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { AppError } from "../cli/foundation/error-map.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { color } from "../lib/ui/color.ts"
import { validateDni, validateProcess } from "../validation/input.ts"
import { dryMeta, provenance } from "../workflows/plataforma.ts"
import { options, outputOptions, result } from "./shared.ts"

export function hojaVidaCommand(): Command {
	const group = new Command("hoja-vida").description("Inspect candidate hoja de vida availability")
	const get = new Command("get").description(
		"Return needs-recon until DetalleHDV POST shape is confirmed",
	)

	for (const flag of getGlobalFlagDefs()) {
		group.option(flag.flag, flag.description)
		get.option(flag.flag, flag.description)
	}

	get
		.option("--candidate-id <id>", "candidate or hoja de vida id from candidatos output")
		.option("--dni <dni>", "DNI fallback when paired with --process")
		.option("--process <id>", "JNE process id when using --dni")
		.option("--expediente <code>", "expediente resolver")
		.action((raw: Record<string, unknown>, cmd: Command) => {
			const opts = options<{
				candidateId?: string
				dni?: string
				process?: string
				expediente?: string
			}>(cmd, raw)
			if (opts.dni) validateDni(opts.dni)
			if (opts.process) validateProcess(opts.process)
			if (!opts.candidateId && !(opts.dni && opts.process) && !opts.expediente) {
				throw new AppError("VALIDATION", {
					name: "ValidationError",
					human: "hoja-vida get requires --candidate-id, --dni plus --process, or --expediente",
					exitCode: 2,
				})
			}
			const payload = result(
				{
					ok: false,
					dryRun: Boolean(opts.dryRun),
					status: opts.dryRun ? "would-query" : "needs-recon",
					input: {
						candidateId: opts.candidateId,
						dni: opts.dni,
						dniRedacted: opts.dni ? `${opts.dni.slice(0, 4)}****` : undefined,
						process: opts.process,
						expediente: opts.expediente,
					},
					candidate: null,
					sections: [],
					reason:
						"The page form action is confirmed, but the live DetalleHDV POST response shape was not captured in recon.",
					provenance: provenance(
						"https://plataformahistorico.jne.gob.pe/ListaDeCandidatos/DetalleHDV",
						"needs-recon",
					),
					meta: dryMeta("https://plataformahistorico.jne.gob.pe/ListaDeCandidatos/DetalleHDV"),
				},
				opts.fields,
			)
			emit(payload, outputOptions(opts), (value) => {
				process.stdout.write(`${color.bold("Hoja de vida")}\n`)
				process.stdout.write(`  ${color.warn(String((value as Record<string, unknown>).status))}\n`)
				process.stdout.write(`  ${(value as Record<string, unknown>).reason}\n`)
			})
			emitNextSteps(
				[
					{
						command: "jne-cli candidatos search --dni <dni> --process <id>",
						description: "obtain DetalleHDV ids",
					},
				],
				outputOptions(opts),
			)
		})

	group.addCommand(get)
	return group
}
