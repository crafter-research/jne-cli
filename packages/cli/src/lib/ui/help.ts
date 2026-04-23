import type { Command } from "commander"
import { printBanner } from "../banner.ts"
import { color } from "./color.ts"

export function mountHelp(program: Command, version: string): void {
	program.configureHelp({
		sortSubcommands: true,
		subcommandTerm: (cmd) =>
			cmd.name() + (cmd.aliases().length ? ` (${cmd.aliases().join(", ")})` : ""),
		formatHelp: (cmd, helper) => {
			const lines: string[] = []
			if (cmd === program) printBanner(version, true)

			lines.push(color.bold("USAGE"))
			lines.push(`  ${color.accent(helper.commandUsage(cmd))}`)

			if (cmd.description()) {
				lines.push("")
				lines.push(color.bold("DESCRIPTION"))
				lines.push(`  ${cmd.description()}`)
			}

			const commands = helper.visibleCommands(cmd)
			if (commands.length) {
				const width = commands.reduce(
					(max, sub) => Math.max(max, helper.subcommandTerm(sub).length),
					0,
				)
				lines.push("")
				lines.push(color.bold("COMMANDS"))
				for (const sub of commands) {
					lines.push(
						`  ${color.accent(helper.subcommandTerm(sub).padEnd(width))}  ${color.muted(sub.description())}`,
					)
				}
			}

			const options = helper.visibleOptions(cmd)
			if (options.length) {
				const width = options.reduce((max, opt) => Math.max(max, helper.optionTerm(opt).length), 0)
				lines.push("")
				lines.push(color.bold("OPTIONS"))
				for (const opt of options) {
					lines.push(
						`  ${color.info(helper.optionTerm(opt).padEnd(width))}  ${color.muted(helper.optionDescription(opt))}`,
					)
				}
			}

			const examples = examplesFor(cmd, program)
			if (examples.length) {
				lines.push("")
				lines.push(color.bold("EXAMPLES"))
				for (const item of examples) example(lines, item.comment, item.command)
			}

			return `${lines.join("\n")}\n`
		},
	})
}

function examplesFor(cmd: Command, program: Command): { comment: string; command: string }[] {
	const key = commandKey(cmd, program)
	const examples: Record<string, { comment: string; command: string }[]> = {
		"": [
			{ comment: "Check portal reachability", command: "status --json" },
			{ comment: "List electoral processes", command: "procesos list --limit 5" },
			{
				comment: "Search a public candidate record",
				command: "candidatos search --dni 45183349 --process 84 --json",
			},
			{ comment: "Inspect an expediente code", command: "expedientes get ERM.2018002685 --json" },
			{
				comment: "Search proclaimed authorities",
				command: "autoridades search --process 84 --type regional --ubigeo 150000",
			},
		],
		status: [
			{ comment: "Check the live process endpoint", command: "status --json" },
			{ comment: "Validate without calling JNE", command: "status --dry-run --json" },
			{ comment: "Use the alias", command: "whoami --json" },
		],
		schema: [
			{ comment: "List schema resources", command: "schema --json" },
			{ comment: "Print candidate schema", command: "schema candidatos --json" },
			{ comment: "Use a friendly alias", command: "schema candidato --json" },
		],
		procesos: [
			{ comment: "List recent processes", command: "procesos list --limit 5" },
			{ comment: "Return JSON", command: "procesos list --limit 5 --json" },
			{ comment: "Validate request shape", command: "procesos list --limit 5 --dry-run --json" },
		],
		"procesos list": [
			{ comment: "List recent processes", command: "procesos list --limit 5" },
			{ comment: "List active processes", command: "procesos list --active --limit 5 --json" },
			{ comment: "Emit NDJSON", command: "procesos list --limit 5 --output ndjson" },
		],
		candidatos: [
			{
				comment: "Search by DNI and process",
				command: "candidatos search --dni 71239256 --process 84 --json",
			},
			{
				comment: "Dry-run a lookup",
				command: "candidatos search --dni 71239256 --process 84 --dry-run --json",
			},
			{
				comment: "Use canonical params",
				command: 'candidatos search --params \'{"dni":"71239256","process":"84"}\' --json',
			},
		],
		"candidatos search": [
			{
				comment: "Search by DNI and process",
				command: "candidatos search --dni 71239256 --process 84 --json",
			},
			{
				comment: "Limit results",
				command: "candidatos search --dni 71239256 --process 84 --limit 5",
			},
			{
				comment: "Use canonical params",
				command: 'candidatos search --params \'{"dni":"71239256","process":"84"}\' --json',
			},
		],
		expedientes: [
			{ comment: "Fetch an expediente", command: "expedientes get ERM.2018002685 --json" },
			{
				comment: "Dry-run an expediente lookup",
				command: "expedientes get ERM.2018002685 --dry-run --json",
			},
			{
				comment: "Select fields",
				command: "expedientes get ERM.2018002685 --fields status,input,meta --json",
			},
		],
		"expedientes get": [
			{ comment: "Fetch an expediente", command: "expedientes get ERM.2018002685 --json" },
			{
				comment: "Dry-run an expediente lookup",
				command: "expedientes get ERM.2018002685 --dry-run --json",
			},
			{ comment: "Emit table mode", command: "expedientes get ERM.2018002685 --output table" },
		],
		autoridades: [
			{
				comment: "Search district authorities",
				command: "autoridades search --process 84 --type alcalde --ubigeo 150102 --limit 3 --json",
			},
			{
				comment: "Search regional authorities",
				command: "autoridades search --process 84 --type gobernador --ubigeo 150000 --limit 3",
			},
			{
				comment: "Validate request shape",
				command: "autoridades search --process 84 --type alcalde --ubigeo 150101 --dry-run --json",
			},
		],
		"autoridades search": [
			{
				comment: "Search district authorities",
				command: "autoridades search --process 84 --type alcalde --ubigeo 150102 --limit 3 --json",
			},
			{
				comment: "Search by canonical type id",
				command: "autoridades search --process 84 --type 6 --ubigeo 150102 --limit 3",
			},
			{
				comment: "Validate request shape",
				command: "autoridades search --process 84 --type alcalde --ubigeo 150101 --dry-run --json",
			},
		],
		"hoja-vida": [
			{
				comment: "Check recon status by candidate id",
				command: "hoja-vida get --candidate-id 9966 --json",
			},
			{
				comment: "Check recon status by DNI",
				command: "hoja-vida get --dni 71239256 --process 84 --json",
			},
			{
				comment: "Check recon status by expediente",
				command: "hoja-vida get --expediente ERM.2018002685 --json",
			},
		],
		"hoja-vida get": [
			{
				comment: "Check recon status by candidate id",
				command: "hoja-vida get --candidate-id 9966 --json",
			},
			{
				comment: "Check recon status by DNI",
				command: "hoja-vida get --dni 71239256 --process 84 --json",
			},
			{
				comment: "Check recon status by expediente",
				command: "hoja-vida get --expediente ERM.2018002685 --json",
			},
		],
	}
	return examples[key] ?? []
}

function commandKey(cmd: Command, program: Command): string {
	const names: string[] = []
	let current: Command | null = cmd
	while (current && current !== program) {
		names.unshift(current.name())
		current = current.parent ?? null
	}
	return names.join(" ")
}

function example(lines: string[], comment: string, command: string): void {
	lines.push(`  ${color.muted("#")} ${color.dim(comment)}`)
	lines.push(`  ${color.accent("jne-cli")} ${color.info(command)}`)
	lines.push("")
}
