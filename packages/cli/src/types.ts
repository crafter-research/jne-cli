export type JneProvenance = {
	source: "plataforma"
	sourceUrl: string
	official: true
	fetchedAt: string
	cached: false
	endpointStatus: "confirmed-json-endpoint" | "confirmed-page-endpoint" | "needs-recon"
}

export type JneMeta = {
	requestId: string
	durationMs: number
	rateLimit: {
		policy: string
		remaining: string | null
		resetAt: string | null
	}
	endpoint?: string
	httpStatus?: number
}

export type JneEnvelope<TStatus extends string> = {
	ok: boolean
	dryRun: boolean
	status: TStatus
	provenance: JneProvenance
	meta: JneMeta
}

export type JneProcess = {
	processId: number
	name: string
	sigla: string
	typeId: number
	type: string
	status: string
	openDate: string | null
	closeDate: string | null
	callDate: string | null
	jeeCount: number | null
}

export type CandidateRecord = {
	candidateId: string | null
	dni: string | null
	dniRedacted: string | null
	fullName: string
	apellidoPaterno: string | null
	apellidoMaterno: string | null
	nombres: string | null
	organization: string | null
	electionType: string | null
	office: string | null
	geography: {
		label: string | null
		department: string | null
		province: string | null
		district: string | null
		ubigeo: string | null
	}
	expedienteCode: string | null
	status: string | null
	links: {
		expediente: string | null
		hojaVida: string | null
		dadivas: string | null
	}
	rawIds: {
		hojaVidaId: number | null
		organizationId: number | null
		processId: number | null
		expedienteId: number | null
		juradoElectoralId: number | null
	}
}

export type AuthorityRecord = {
	authorityId: string | null
	candidateId: string | null
	dni: string | null
	dniRedacted: string | null
	fullName: string
	organization: string | null
	office: string | null
	processId: number | null
	process: string | null
	geography: {
		region: string | null
		province: string | null
		district: string | null
		ubigeo: string | null
	}
	expedienteCode: string | null
	links: {
		expediente: string | null
		hojaVida: string | null
		planGobierno: string | null
		acta: string | null
	}
}

export type ExpedienteRecord = {
	expedienteCode: string
	internalCode: string | null
	type: string | null
	matter: string | null
	status: string | null
	jneStatus: string | null
	receivedAt: string | null
	organization: string | null
	electionType: string | null
	listStatus: string | null
	documents: Array<{
		date: string | null
		number: string | null
		type: string | null
		createdAt: string | null
		party: string | null
		subject: string | null
		status: string | null
		publishedAt: string | null
		fileUrl: string | null
	}>
	candidates: Array<{
		fullName: string | null
		dni: string | null
		dniRedacted: string | null
		organization: string | null
		office: string | null
		hojaVidaId: number | null
	}>
	related: Array<{
		expedienteCode: string | null
		type: string | null
	}>
}
