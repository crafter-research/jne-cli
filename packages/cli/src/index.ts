import { Command } from "commander"
import pkg from "../package.json" with { type: "json" }
import { reportError } from "./cli/agent/json-mode.ts"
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

if (process.argv.slice(2).length === 0) {
	process.argv.push("--help")
}

assertNotKilled()

program.parseAsync(process.argv).catch((err) => {
	const opts = program.optsWithGlobals<Record<string, unknown>>()
	reportError(err, {
		json: Boolean(opts.json),
		output: opts.output as "auto" | "json" | "ndjson" | undefined,
		quiet: Boolean(opts.quiet),
	})
	const code =
		err && typeof err === "object" && "exitCode" in err
			? Number((err as { exitCode: unknown }).exitCode)
			: 1
	process.exit(Number.isFinite(code) ? code : 1)
})
