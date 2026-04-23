import { Command } from "commander"
import pkg from "../package.json" with { type: "json" }
import { reportError } from "./cli/agent/json-mode.ts"
import { AppError } from "./cli/foundation/error-map.ts"
import { getGlobalFlagDefs } from "./cli/foundation/global-flags.ts"
import { assertNotKilled } from "./cli/safety/killswitch.ts"
import { autoridadesCommand } from "./commands/autoridades.ts"
import { candidatosCommand } from "./commands/candidatos.ts"
import { expedientesCommand } from "./commands/expedientes.ts"
import { hojaVidaCommand } from "./commands/hoja-vida.ts"
import { procesosCommand } from "./commands/procesos.ts"
import { schemaCommand } from "./commands/schema.ts"
import { statusCommand } from "./commands/status.ts"
import { mountHelp } from "./lib/ui/help.ts"

if (process.argv.length === 3 && process.argv[2] === "--version") {
	process.stdout.write(`${pkg.version}\n`)
	process.exit(0)
}

const program = new Command()

program
	.name("jne-cli")
	.description("Agent-first CLI for JNE public electoral data.")
	.version(pkg.version, "-V, --cli-version", "print the jne-cli version")

for (const flag of getGlobalFlagDefs()) program.option(flag.flag, flag.description)

mountHelp(program, pkg.version)

program.addCommand(statusCommand())
program.addCommand(schemaCommand())
program.addCommand(procesosCommand())
program.addCommand(candidatosCommand())
program.addCommand(expedientesCommand())
program.addCommand(autoridadesCommand())
program.addCommand(hojaVidaCommand())

configureParseErrors(program)

if (process.argv.slice(2).length === 0) {
	process.argv.push("--help")
}

assertNotKilled()

program.parseAsync(process.argv).catch((err) => {
	if (isHelpDisplayed(err)) process.exit(0)
	const opts = program.optsWithGlobals<Record<string, unknown>>()
	const error = normalizeError(err)
	reportError(error, {
		json: Boolean(opts.json) || argvHas("--json"),
		output: argvOutputMode(opts.output),
		quiet: Boolean(opts.quiet),
	})
	const code = error.exitCode
	process.exit(Number.isFinite(code) ? code : 1)
})

function normalizeError(err: unknown): AppError {
	if (err instanceof AppError) return err
	if (err && typeof err === "object" && "code" in err) {
		const code = String((err as { code: unknown }).code)
		if (code.startsWith("commander.")) {
			return new AppError("VALIDATION", {
				name: "ValidationError",
				human: err instanceof Error ? err.message : String(err),
				hint: "Run `jne-cli --help` or `jne-cli <command> --help` for valid commands and flags.",
				exitCode: 2,
			})
		}
	}
	return new AppError("UNKNOWN", {
		name: "UnknownError",
		human: err instanceof Error ? err.message : String(err),
		exitCode: 1,
	})
}

function isHelpDisplayed(err: unknown): boolean {
	return (
		err instanceof Error &&
		"code" in err &&
		String((err as { code: unknown }).code) === "commander.helpDisplayed"
	)
}

function argvHas(flag: string): boolean {
	return process.argv.includes(flag)
}

function argvOutputMode(raw: unknown): "auto" | "json" | "ndjson" | undefined {
	const index = process.argv.indexOf("--output")
	const value = typeof raw === "string" ? raw : index >= 0 ? process.argv[index + 1] : undefined
	if (value === "json" || value === "ndjson") return value
	return undefined
}

function configureParseErrors(command: Command): void {
	command.exitOverride()
	command.configureOutput({ writeErr: () => {} })
	for (const child of command.commands) configureParseErrors(child)
}
