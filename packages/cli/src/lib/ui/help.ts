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

			if (cmd === program) {
				lines.push("")
				lines.push(color.bold("EXAMPLES"))
				example(lines, "Check portal reachability", "status --json")
				example(lines, "List electoral processes", "procesos list --limit 5")
				example(
					lines,
					"Search a public candidate record",
					"candidatos search --dni 45183349 --process 84 --json",
				)
				example(lines, "Inspect an expediente code", "expedientes get ERM.2018002685 --json")
				example(
					lines,
					"Search proclaimed authorities",
					"autoridades search --process 84 --type regional --ubigeo 150000",
				)
			}

			return `${lines.join("\n")}\n`
		},
	})
}

function example(lines: string[], comment: string, command: string): void {
	lines.push(`  ${color.muted("#")} ${color.dim(comment)}`)
	lines.push(`  ${color.accent("jne-cli")} ${color.info(command)}`)
	lines.push("")
}
