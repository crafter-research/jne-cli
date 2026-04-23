import { Command } from "commander"
import { emit } from "../cli/agent/json-mode.ts"
import { emitNextSteps } from "../cli/agent/next-steps.ts"
import { getGlobalFlagDefs } from "../cli/foundation/global-flags.ts"
import { color } from "../lib/ui/color.ts"
import type { AuthorityRecord } from "../types.ts"
import { validateLimit, validateProcess, validateUbigeo, validation } from "../validation/input.ts"
import {
	dryMeta,
	fetchAuthorities,
	meta,
	provenance,
	typeIdFromLabel,
} from "../workflows/plataforma.ts"
import { options, outputOptions, result, withSpinner } from "./shared.ts"

const TYPE_ALIASES: Record<string, string> = {
	presidente: "presidencial",
	vicepresidente: "presidencial",
	presidencial: "presidencial",
	congresista: "congresal",
	congreso: "congresal",
	congresal: "congresal",
	"parlamento-andino": "parlamento-andino",
	andino: "parlamento-andino",
	gobernador: "regional",
	"gobernador-regional": "regional",
	vicegobernador: "regional",
	"consejero-regional": "regional",
	regional: "regional",
	alcalde: "provincial",
	"alcalde-provincial": "provincial",
	"alcalde-distrital": "distrital",
	provincial: "provincial",
	distrital: "distrital",
	regidor: "provincial",
	"regidor-provincial": "provincial",
	"regidor-distrital": "distrital",
	"1": "1",
	"2": "2",
	"3": "3",
	"4": "4",
	"5": "5",
	"6": "6",
}

export function autoridadesCommand(): Command {
	const group = new Command("autoridades").description("Search proclaimed JNE authorities")
	const search = new Command("search").description(
		"Search proclaimed authorities by process, election type, and ubigeo",
	)

	for (const flag of getGlobalFlagDefs()) {
		group.option(flag.flag, flag.description)
		search.option(flag.flag, flag.description)
	}

	search
		.option("--process <id>", "JNE electoral process id, for example 84")
		.option(
			"--type <type>",
			'Type of authority. Accepts: alcalde, regidor, gobernador, congresista, presidencial, or canonical codes (1-6). "alcalde" with 6-digit ubigeo -> distrital, else -> provincial.',
		)
		.option("--ubigeo <code>", "2, 4, or 6 digit ubigeo")
		.option("--limit <n>", "max records to return", "20")
		.action(async (raw: Record<string, unknown>, cmd: Command) => {
			const opts = options<{ process?: string; type?: string; ubigeo?: string; limit?: string }>(
				cmd,
				raw,
			)
			const processId = validateProcess(opts.process)
			if (!processId) throw validation("autoridades search requires --process <id>")
			if (!opts.type) throw validation("autoridades search requires --type")
			const ubigeo = validateUbigeo(opts.ubigeo) ?? "000000"
			const rawType = opts.type.trim().toLowerCase()
			const normalizedType =
				rawType === "alcalde" && opts.ubigeo?.trim().length === 6
					? "distrital"
					: (TYPE_ALIASES[rawType] ?? opts.type)
			const typeId = typeIdFromLabel(normalizedType)
			const limit = validateLimit(opts.limit, 20)

			if (opts.dryRun) {
				const payload = result(
					{
						ok: true,
						dryRun: true,
						status: "would-query",
						input: { process: processId, type: normalizedType, typeId, ubigeo, limit },
						count: 0,
						authorities: [],
						provenance: provenance(
							"https://plataformahistorico.jne.gob.pe/AutoridadesProclamadas/BusquedaAutoridadesProclamadas",
							"confirmed-json-endpoint",
						),
						meta: dryMeta(
							"https://plataformahistorico.jne.gob.pe/AutoridadesProclamadas/BusquedaAutoridadesProclamadas",
						),
					},
					opts.fields,
				)
				emit(payload, outputOptions(opts), renderAuthorities)
				return
			}

			const { authorities, http } = await withSpinner(opts, "Searching authorities", () =>
				fetchAuthorities({ processId, typeId, ubigeo, timeoutMs: opts.timeoutMs }),
			)
			const rows = authorities.slice(0, limit)
			const payload = result(
				{
					ok: true,
					dryRun: false,
					status: rows.length ? "found" : "not_found",
					input: { process: processId, type: normalizedType, typeId, ubigeo, limit },
					count: rows.length,
					authorities: rows,
					provenance: provenance(http.url, "confirmed-json-endpoint"),
					meta: meta(http),
				},
				opts.fields,
			)
			emit(payload, outputOptions(opts), renderAuthorities)
			emitNextSteps(
				[
					{
						command: "jne-cli candidatos search --dni <dni> --process <id>",
						description: "open candidate history",
					},
					{
						command: "jne-cli expedientes get <expediente>",
						description: "inspect proclamation expediente",
					},
				],
				outputOptions(opts),
			)
		})

	group.addCommand(search)
	return group
}

function renderAuthorities(value: Record<string, unknown>): void {
	const rows = Array.isArray(value.authorities) ? (value.authorities as AuthorityRecord[]) : []
	process.stdout.write(`${color.bold("Authorities")} ${color.muted(`(${rows.length})`)}\n`)
	for (const row of rows) {
		process.stdout.write(`\n  ${color.accent(row.fullName)}\n`)
		process.stdout.write(`  DNI: ${color.info(row.dniRedacted ?? "")}\n`)
		process.stdout.write(`  Office: ${row.office ?? ""}\n`)
		process.stdout.write(`  Organization: ${row.organization ?? ""}\n`)
		process.stdout.write(
			`  Geography: ${[row.geography.region, row.geography.province, row.geography.district].filter(Boolean).join(" / ")}\n`,
		)
		process.stdout.write(`  Expediente: ${color.code(row.expedienteCode ?? "")}\n`)
	}
	if (rows.length === 0) process.stdout.write(`  ${color.muted("No records found")}\n`)
}
