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
	isDemo: boolean;
	targetDate: string;
	tasks: PortalTask[];
	documents: PortalDocument[];
	activity: PortalActivity[];
}

export const DEMO_ACCESS_CODE = "demo-portal";

const DAY_MS = 86_400_000;

function buildDemoData(now: number) {
	const daysFrom = (n: number) => new Date(now + n * DAY_MS).toISOString();

	const tasks: PortalTask[] = [
		{
			id: "task-1",
			title: "Upload proof of address",
			details:
				"Recent utility bill or bank statement is needed before the next dispute round goes out.",
			status: "open",
			dueDate: daysFrom(5),
			documentType: "Proof of address",
			priority: "high",
		},
		{
			id: "task-2",
			title: "Review the draft dispute letter",
			details: "Confirm the account details and supporting facts before the letter is finalized.",
			status: "submitted",
			submittedAt: daysFrom(-2),
			priority: "medium",
		},
		{
			id: "task-3",
			title: "Provide updated ID photo",
			details: "A clearer image is needed for identity verification in the portal.",
			status: "approved",
			submittedAt: daysFrom(-6),
			priority: "low",
		},
	];

	const documents: PortalDocument[] = [
		{
			id: "doc-1",
			title: "Driver license",
			type: "Identity document",
			status: "approved",
			uploadedAt: daysFrom(-7),
			sizeLabel: "1.2 MB",
			source: "client",
		},
		{
			id: "doc-2",
			title: "Electric bill",
			type: "Proof of address",
			status: "needs_review",
			uploadedAt: daysFrom(-2),
			sizeLabel: "842 KB",
			source: "client",
		},
		{
			id: "doc-3",
			title: "Client summary memo",
			type: "Agency note",
			status: "uploaded",
			uploadedAt: daysFrom(-1),
			sizeLabel: "64 KB",
			source: "agency",
		},
	];

	const activity: PortalActivity[] = [
		{
			id: "activity-1",
			title: "Review queued",
			description: "Your proof of address is waiting for agency review.",
			timestamp: daysFrom(-1),
			tone: "neutral",
		},
		{
			id: "activity-2",
			title: "Draft prepared",
			description: "A first-round dispute draft was prepared from your current case notes.",
			timestamp: daysFrom(-2),
			tone: "positive",
		},
		{
			id: "activity-3",
			title: "Action needed",
			description: "Upload an updated address document to keep the next filing on schedule.",
			timestamp: daysFrom(-3),
			tone: "alert",
		},
	];

	return { tasks, documents, activity, targetDate: daysFrom(5) };
}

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

export function getPortalSnapshot(
	accessCode: string,
	now: number = Date.now(),
): PortalSnapshot | null {
	if (accessCode.trim().toLowerCase() !== DEMO_ACCESS_CODE) return null;

	const { tasks, documents, activity, targetDate } = buildDemoData(now);
	return {
		accessCode,
		clientName: "Demo client case",
		agencyName: "Credit Fix Pro",
		caseStatusLabel: "Awaiting documents",
		caseStatusTone: "secondary",
		progress: 64,
		nextAction: "Upload the requested address document so the next dispute can be finalized.",
		isDemo: true,
		targetDate,
		tasks,
		documents,
		activity,
	};
}

export function isTaskOverdue(task: PortalTask, now: number = Date.now()): boolean {
	return task.status === "open" && !!task.dueDate && Date.parse(task.dueDate) < now;
}

export function getMaskedAccessCode(accessCode: string) {
	return maskAccessCode(accessCode);
}
