import { join } from "node:path"

export function configDir(app = "jne-cli"): string {
	return process.env.XDG_CONFIG_HOME || join(process.env.HOME || ".", ".config", app)
}

export function dataDir(app = "jne-cli"): string {
	return process.env.XDG_DATA_HOME || join(process.env.HOME || ".", ".local", "share", app)
}

export function cacheDir(app = "jne-cli"): string {
	return process.env.XDG_CACHE_HOME || join(process.env.HOME || ".", ".cache", app)
}
