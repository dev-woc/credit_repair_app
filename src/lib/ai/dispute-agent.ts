// Dispute Intelligence Agent — pure library code (no DB access).
// Callers pass in rows and persist the results. Design: PHASE2_AI_DESIGN.md §2–5.
import { z } from "zod";
import { formatBureauName, getDisputeLetterStage } from "@/lib/dispute-letters";
import type { DisputeLetter } from "@/types";
import type { ClaudeClient, ClaudeMessage } from "./client";
import {
	type ValidationResult,
	type ValidationViolation,
	validateDisputeLetter,
} from "./dispute-letter-validator";
import { FCRA_BASIS_KEYS, type FcraBasis, fcraBasisSchema } from "./fcra";
import { type AnalysisInput, buildAnalysisPrompt } from "./prompts/analysis";
import {
	buildLetterPrompt,
	buildRetryMessage,
	fillAccountNumberPlaceholder,
	type LetterPromptInput,
} from "./prompts/letter";

export type { AnalysisInput } from "./prompts/analysis";
export type { LetterPromptInput } from "./prompts/letter";

// ---------------------------------------------------------------- analysis

export class AnalysisParseError extends Error {
	rawText: string;
	constructor(message: string, rawText: string) {
		super(message);
		this.name = "AnalysisParseError";
		this.rawText = rawText;
	}
}

export const analysisItemSchema = z.object({
	tradelineId: z.string().min(1),
	disputeItemId: z.string().min(1).nullish(),
	priorityRank: z.number().int().positive(),
	fcraBasis: fcraBasisSchema,
	strategy: z.string(),
	reason: z.string(),
	removalProbability: z.enum(["high", "medium", "low"]),
	estimatedScoreImpact: z.string().min(1),
	rationale: z.string(),
});

export const analysisResponseSchema = z.object({
	items: z.array(analysisItemSchema),
	summary: z.string(),
});

export type AnalysisItem = z.infer<typeof analysisItemSchema>;

export interface AnalysisResult {
	items: AnalysisItem[];
	summary: string;
	model: string;
	/** IDs the model returned that were not in the input (dropped, reported for audit). */
	droppedUnknownIds: AnalysisItem[];
}

function stripCodeFences(text: string): string {
	const trimmed = text.trim();
	const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
	return (fenced ? fenced[1] : trimmed).trim();
}

export async function analyzeDisputes(
	input: AnalysisInput,
	deps: { client: ClaudeClient },
): Promise<AnalysisResult> {
	const { system, user } = buildAnalysisPrompt(input);
	const res = await deps.client.complete({
		system,
		messages: [{ role: "user", content: user }],
		maxTokens: 4096,
	});

	let json: unknown;
	try {
		json = JSON.parse(stripCodeFences(res.text));
	} catch (err) {
		throw new AnalysisParseError(
			`Analysis response was not valid JSON: ${(err as Error).message}`,
			res.text,
		);
	}
	const parsed = analysisResponseSchema.safeParse(json);
	if (!parsed.success) {
		throw new AnalysisParseError(
			`Analysis response failed schema validation: ${parsed.error.message}`,
			res.text,
		);
	}

	const tradelineIds = new Set(input.tradelines.map((t) => t.id));
	const disputeItemIds = new Set(input.disputeItems.map((d) => d.id));
	const kept: AnalysisItem[] = [];
	const dropped: AnalysisItem[] = [];
	for (const item of parsed.data.items) {
		const known =
			tradelineIds.has(item.tradelineId) &&
			(item.disputeItemId == null || disputeItemIds.has(item.disputeItemId));
		(known ? kept : dropped).push(item);
	}
	kept.sort((a, b) => a.priorityRank - b.priorityRank);

	return {
		items: kept,
		summary: parsed.data.summary,
		model: res.model,
		droppedUnknownIds: dropped,
	};
}

// ------------------------------------------------------------------ letter

export interface LetterAttempt {
	letterText: string;
	rationale: string;
	validation: ValidationResult;
}

export interface GenerateLetterResult {
	status: "draft" | "needs_manual_draft";
	letterText: string;
	rationale: string;
	validation: ValidationResult;
	attempts: LetterAttempt[];
	model: string;
}

export interface GenerateLetterInput extends LetterPromptInput {
	/** Defaults to the full allow-list. */
	allowedCitations?: FcraBasis[];
}

function parseLetterSections(text: string): { letter: string; rationale: string } | null {
	const letter = text.match(/<letter>([\s\S]*?)<\/letter>/i)?.[1]?.trim();
	if (!letter) return null;
	const rationale = text.match(/<rationale>([\s\S]*?)<\/rationale>/i)?.[1]?.trim() ?? "";
	return { letter, rationale };
}

export async function generateDisputeLetterWithAi(
	input: GenerateLetterInput,
	deps: { client: ClaudeClient },
): Promise<GenerateLetterResult> {
	const { system, user } = buildLetterPrompt(input);
	const messages: ClaudeMessage[] = [{ role: "user", content: user }];
	const attempts: LetterAttempt[] = [];
	const allowedCitations = input.allowedCitations ?? [...FCRA_BASIS_KEYS];
	const recentLetters = input.priorLetters.map((l) => l.letterText);
	let model = "";

	for (let i = 0; i < 2; i++) {
		const res = await deps.client.complete({ system, messages, maxTokens: 2048 });
		model = res.model;
		const sections = parseLetterSections(res.text);

		let attempt: LetterAttempt;
		if (!sections) {
			const violation: ValidationViolation = {
				rule: "malformed_output",
				severity: "reject",
				matchedText: res.text.trim().slice(0, 200) || "(empty response)",
			};
			attempt = {
				letterText: fillAccountNumberPlaceholder(res.text.trim(), input.tradeline.accountNumber),
				rationale: "",
				validation: { verdict: "reject", violations: [violation] },
			};
		} else {
			// Validate the raw model text (placeholder intact); fill the real number afterwards.
			const validation = validateDisputeLetter(sections.letter, {
				tradeline: input.tradeline,
				fcraBasis: input.analysis.fcraBasis,
				allowedCitations,
				recentLetters,
			});
			attempt = {
				letterText: fillAccountNumberPlaceholder(sections.letter, input.tradeline.accountNumber),
				rationale: sections.rationale,
				validation,
			};
		}
		attempts.push(attempt);

		if (attempt.validation.verdict !== "reject") break;
		if (i === 0) {
			messages.push(
				{ role: "assistant", content: res.text },
				{ role: "user", content: buildRetryMessage(attempt.validation.violations) },
			);
		}
	}

	const last = attempts[attempts.length - 1];
	return {
		status: last.validation.verdict === "reject" ? "needs_manual_draft" : "draft",
		letterText: last.letterText,
		rationale: last.rationale,
		validation: last.validation,
		attempts,
		model,
	};
}

// ------------------------------------------------------------- persistence

export type DisputeLetterInsert = Pick<
	DisputeLetter,
	"agencyId" | "clientId" | "disputeItemId" | "letterText"
> &
	Partial<Pick<DisputeLetter, "roundNumber" | "type" | "status" | "recipientName" | "metadata">>;

export interface InsertContext {
	agencyId: string;
	clientId: string;
	disputeItem: { id: string; bureau: string; status: string; roundNumber: number };
	fcraBasis: FcraBasis;
	uniquenessSeed: string;
}

export function toDisputeLetterInsert(
	result: GenerateLetterResult,
	ctx: InsertContext,
): DisputeLetterInsert {
	const validationFlags = result.validation.violations.filter((v) => v.severity === "flag");
	return {
		agencyId: ctx.agencyId,
		clientId: ctx.clientId,
		disputeItemId: ctx.disputeItem.id,
		roundNumber: ctx.disputeItem.roundNumber,
		type: getDisputeLetterStage({
			round: ctx.disputeItem.roundNumber,
			status: ctx.disputeItem.status,
		}),
		status: result.status,
		recipientName: formatBureauName(ctx.disputeItem.bureau),
		letterText: result.letterText,
		metadata: JSON.stringify({
			source: "ai",
			model: result.model,
			fcraBasis: ctx.fcraBasis,
			rationale: result.rationale,
			validation: result.validation,
			validationFlags,
			attempts: result.attempts,
			uniquenessSeed: ctx.uniquenessSeed,
		}),
	};
}
