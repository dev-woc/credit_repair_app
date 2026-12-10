export type PortalTaskStatus = "open" | "submitted" | "approved" | "rejected" | "expired";
export type PortalDocumentStatus = "uploaded" | "needs_review" | "approved";
export type PortalActivityTone = "neutral" | "positive" | "alert";

export interface PortalTask {
	id: string;
	title: string;
	details: string;
	status: PortalTaskStatus;
	dueDate?: string;
	submittedAt?: string;
	reviewerNote?: string;
	documentType?: string;
	priority: "low" | "medium" | "high";
}

export interface PortalDocument {
	id: string;
	title: string;
	type: string;
	status: PortalDocumentStatus;
	uploadedAt: string;
	sizeLabel: string;
	source: "client" | "agency";
}

export interface PortalActivity {
	id: string;
	title: string;
	description: string;
	timestamp: string;
	tone: PortalActivityTone;
}

export interface PortalSnapshot {
	accessCode: string;
	clientName: string;
	agencyName: string;
	caseStatusLabel: string;
	caseStatusTone: "default" | "secondary" | "outline";
	progress: number;
	nextAction: string;
	tasks: PortalTask[];
	documents: PortalDocument[];
	activity: PortalActivity[];
}

const TASKS: PortalTask[] = [
	{
		id: "task-1",
		title: "Upload proof of address",
		details:
			"Recent utility bill or bank statement is needed before the next dispute round goes out.",
		status: "open",
		dueDate: "2026-04-02T00:00:00.000Z",
		documentType: "Proof of address",
		priority: "high",
	},
	{
		id: "task-2",
		title: "Review the draft dispute letter",
		details: "Confirm the account details and supporting facts before the letter is finalized.",
		status: "submitted",
		submittedAt: "2026-03-28T00:00:00.000Z",
		priority: "medium",
	},
	{
		id: "task-3",
		title: "Provide updated ID photo",
		details: "A clearer image is needed for identity verification in the portal.",
		status: "approved",
		submittedAt: "2026-03-25T00:00:00.000Z",
		priority: "low",
	},
];

const DOCUMENTS: PortalDocument[] = [
	{
		id: "doc-1",
		title: "Driver license",
		type: "Identity document",
		status: "approved",
		uploadedAt: "2026-03-24T00:00:00.000Z",
		sizeLabel: "1.2 MB",
		source: "client",
	},
	{
		id: "doc-2",
		title: "Electric bill",
		type: "Proof of address",
		status: "needs_review",
		uploadedAt: "2026-03-29T00:00:00.000Z",
		sizeLabel: "842 KB",
		source: "client",
	},
	{
		id: "doc-3",
		title: "Client summary memo",
		type: "Agency note",
		status: "uploaded",
		uploadedAt: "2026-03-30T00:00:00.000Z",
		sizeLabel: "64 KB",
		source: "agency",
	},
];

const ACTIVITY: PortalActivity[] = [
	{
		id: "activity-1",
		title: "Review queued",
		description: "Your proof of address is waiting for agency review.",
		timestamp: "2026-03-30T14:00:00.000Z",
		tone: "neutral",
	},
	{
		id: "activity-2",
		title: "Draft prepared",
		description: "A first-round dispute draft was prepared from your current case notes.",
		timestamp: "2026-03-29T10:30:00.000Z",
		tone: "positive",
	},
	{
		id: "activity-3",
		title: "Action needed",
		description: "Upload an updated address document to keep the next filing on schedule.",
		timestamp: "2026-03-28T09:10:00.000Z",
		tone: "alert",
	},
];

function maskAccessCode(accessCode: string) {
	const trimmed = accessCode.trim();
	if (trimmed.length <= 4) return trimmed;
	return `${"*".repeat(Math.max(0, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export function formatPortalDate(value: string) {
	return new Date(value).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

export function getPortalSnapshot(accessCode: string): PortalSnapshot {
	return {
		accessCode,
		clientName: "Client Portal",
		agencyName: "Credit Fix Pro",
		caseStatusLabel: "Awaiting documents",
		caseStatusTone: "secondary",
		progress: 64,
		nextAction: "Upload the requested address document so the next dispute can be finalized.",
		tasks: TASKS,
		documents: DOCUMENTS,
		activity: ACTIVITY,
	};
}

export function getMaskedAccessCode(accessCode: string) {
	return maskAccessCode(accessCode);
}
