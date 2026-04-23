export function assertNotKilled(): void {
	if (process.env.JNE_CLI_KILLSWITCH === "1") {
		throw new Error("JNE_CLI_KILLSWITCH is enabled")
	}
}
