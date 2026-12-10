import { formatBureauName, getDisputeLetterStage } from "@/lib/dispute-letters";
import type { Agency, Client, DisputeItem, Tradeline } from "@/types";
import type { ValidationViolation } from "../dispute-letter-validator";
import { FCRA_BASES, FCRA_BASIS_KEYS, type FcraBasis } from "../fcra";
import { maskAccountNumber } from "./analysis";

export interface LetterAnalysis {
	fcraBasis: FcraBasis;
	reason: string;
	strategy?: string;
	rationale?: string;
}

export interface PriorLetterRef {
	letterText: string;
	roundNumber?: number;
	status?: string;
}

export interface LetterPromptInput {
	agency: Pick<Agency, "name">;
	client: Pick<Client, "id" | "firstName" | "lastName">;
	disputeItem: Pick<
		DisputeItem,
		"id" | "bureau" | "status" | "roundNumber" | "reason" | "dueDate"
	> &
		Partial<Pick<DisputeItem, "evidenceSummary">>;
	tradeline: Tradeline;
	analysis: LetterAnalysis;
	priorLetters: PriorLetterRef[];
	uniquenessSeed: string;
}

/** Literal phrases the model is told never to produce; mirrors the validator. */
export const PROHIBITED_PHRASES = [
	"will be removed",
	"will be deleted",
	"guaranteed",
	"we promise",
	"we assure",
	"you will see your score increase",
	"100% deletion",
	"certain to",
	"sure to result in",
	"+40 points",
	"boost your score by X points",
	"you are entitled to",
	"you should sue",
] as const;

export const ACCOUNT_NUMBER_PLACEHOLDER = "{{ACCOUNT_NUMBER}}";

/** Replaces every placeholder occurrence with the real (trimmed) account number. */
export function fillAccountNumberPlaceholder(text: string, accountNumber: string): string {
	return text.split(ACCOUNT_NUMBER_PLACEHOLDER).join((accountNumber ?? "").trim());
}

const allowListText = FCRA_BASIS_KEYS.map((key) => {
	const b = FCRA_BASES[key];
	return `- ${b.section} / ${b.usc}`;
}).join("\n");

export const LETTER_SYSTEM_PROMPT = `You draft consumer credit dispute letters addressed to a credit bureau (or furnisher) on behalf of a client of a licensed credit repair agency. Letters address the bureau, never the client.

REQUIRED
- Cite the specific statutory basis you are given (both the section and the U.S.C. citation exactly as provided). A generic "under the FCRA" is not enough.
- Only cite statutes from this allow-list; cite no other section number or U.S.C. section:
${allowListText}
- Use ONLY account numbers, dollar amounts and dates present in the supplied tradeline data. Do not invent any. Do not include today's date or any other date, year, or dollar figure that is not in the tradeline data.
- Where the letter must state the full account number, write exactly \`${ACCOUNT_NUMBER_PLACEHOLDER}\` (it is filled in server-side). Otherwise refer to the account by the masked number / last 4 digits. Never write any other account digits. If \`accountNumberPlaceholder\` is null, do not use the placeholder.
- Match the tone to the stage given (initial / follow_up / escalation).
- Make the wording distinctive for this client and item using the uniqueness seed and details supplied. Do not reuse phrasing from the prior letters shown.

PROHIBITED LANGUAGE (never produce any of these or close variants):
${PROHIBITED_PHRASES.map((p) => `- "${p}"`).join("\n")}
- No outcome guarantees of any kind (guarantee, promise, assure, "100%", "certain to").
- No score or point-count claims at all in the letter (the bureau does not care about the client's score).
- No legal-advice framing aimed at the client.
- No fabricated specifics.

OUTPUT FORMAT (exactly two delimited sections, nothing outside them):
<letter>
...the full plain-text letter...
</letter>
<rationale>
...your internal strategy rationale for the agency reviewer: why this basis, why this wording...
</rationale>`;

export function buildLetterPrompt(input: LetterPromptInput): { system: string; user: string } {
	const { agency, client, disputeItem, tradeline, analysis, priorLetters, uniquenessSeed } = input;
	const stage = getDisputeLetterStage({
		round: disputeItem.roundNumber,
		status: disputeItem.status,
	});
	const basis = FCRA_BASES[analysis.fcraBasis];
	const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

	const payload = {
		stage,
		agencyName: agency.name,
		clientName: `${client.firstName} ${client.lastName}`,
		recipient: formatBureauName(disputeItem.bureau),
		roundNumber: disputeItem.roundNumber,
		requiredCitation: { section: basis.section, usc: basis.usc, title: basis.title },
		reason: analysis.reason,
		strategy: analysis.strategy ?? null,
		evidenceSummary: disputeItem.evidenceSummary ?? "",
		tradeline: {
			creditorName: tradeline.creditorName,
			accountNumberMasked: maskAccountNumber(tradeline.accountNumber),
			accountNumberPlaceholder: tradeline.accountNumber?.trim() ? ACCOUNT_NUMBER_PLACEHOLDER : null,
			accountType: tradeline.accountType,
			accountStatus: tradeline.accountStatus,
			balance: tradeline.balance,
			highCredit: tradeline.highCredit,
			monthlyPayment: tradeline.monthlyPayment,
			reportedDate: iso(tradeline.reportedDate),
			openedDate: iso(tradeline.openedDate),
			closedDate: iso(tradeline.closedDate),
		},
		priorLetters: priorLetters.map((l) => ({
			roundNumber: l.roundNumber ?? null,
			excerpt: l.letterText.slice(0, 600),
		})),
		uniquenessSeed,
	};
	return {
		system: LETTER_SYSTEM_PROMPT,
		user: `Draft the ${stage} dispute letter for this item.\n\n${JSON.stringify(payload, null, 2)}`,
	};
}

export function buildRetryMessage(violations: ValidationViolation[]): string {
	const lines = violations
		.filter((v) => v.severity === "reject")
		.map((v) => `- ${v.rule}: "${v.matchedText}"`);
	return `Your previous draft was rejected by the compliance validator for these violations:\n${lines.join("\n")}\n\nRegenerate the letter without any of this language. Keep the required citation, use only tradeline-sourced numbers and dates, write the full account number only as ${ACCOUNT_NUMBER_PLACEHOLDER} (never any other account digits), and return the same two sections: <letter>…</letter> and <rationale>…</rationale>.`;
}
