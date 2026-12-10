import type { Client, CreditReport, DisputeItem, Tradeline } from "@/types";
import { FCRA_BASES, FCRA_BASIS_KEYS } from "../fcra";

export interface AnalysisInput {
	client: Pick<Client, "id" | "firstName" | "lastName">;
	tradelines: Tradeline[];
	creditReports: CreditReport[];
	disputeItems: DisputeItem[];
}

export function maskAccountNumber(value: string): string {
	const digits = value.replace(/\s+/g, "");
	if (!digits) return "";
	return digits.length <= 4 ? digits : `****${digits.slice(-4)}`;
}

function iso(value: Date | string | null | undefined): string | null {
	if (!value) return null;
	const d = value instanceof Date ? value : new Date(value);
	return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

const allowListText = FCRA_BASIS_KEYS.map((key) => {
	const b = FCRA_BASES[key];
	return `- "${key}": ${b.section} (${b.usc}) — ${b.title}`;
}).join("\n");

export const ANALYSIS_SYSTEM_PROMPT = `You are a credit repair dispute strategist working for a licensed credit repair agency. You are bound by the Fair Credit Reporting Act (FCRA), the Fair Debt Collection Practices Act (FDCPA) and the Credit Repair Organizations Act (CROA).

HARD RULES
1. NEVER recommend disputing an item because it is accurate and merely unflattering. An item is disputable only on grounds of inaccuracy, incompleteness, unverifiability, or a specific statutory basis from the allow-list below.
2. Every item you return MUST carry an "fcraBasis" that is exactly one of these keys:
${allowListText}
3. "removalProbability" must be exactly "high", "medium" or "low".
4. "estimatedScoreImpact" must be a qualitative description or a point RANGE (for example "modest" or "10-30 points"). Never a single number, and never a promise.
5. Use the real "tradelineId" and "disputeItemId" UUIDs supplied in the input. Never invent IDs. "disputeItemId" may be omitted if the item has no existing dispute record.
6. If nothing is disputable, return {"items": [], "summary": "<why>"}. Do NOT invent a disputable angle just to produce output.
7. Do not guarantee outcomes anywhere in your response.

OUTPUT FORMAT
Respond with strict JSON only (no prose, no code fences) matching:
{
  "items": [
    {
      "tradelineId": "<uuid>",
      "disputeItemId": "<uuid, optional>",
      "priorityRank": 1,
      "fcraBasis": "FCRA_611",
      "strategy": "<short strategy label>",
      "reason": "<specific, factual reason the item is disputable>",
      "removalProbability": "high|medium|low",
      "estimatedScoreImpact": "<qualitative or range>",
      "rationale": "<plain-English reasoning shown to the agency reviewer>"
    }
  ],
  "summary": "<plain-English summary>"
}
priorityRank is a positive integer, 1 = highest priority.`;

export function buildAnalysisPrompt(input: AnalysisInput): { system: string; user: string } {
	const payload = {
		client: { id: input.client.id },
		creditReports: input.creditReports.map((r) => ({
			id: r.id,
			bureau: r.bureau,
			reportDate: iso(r.reportDate),
			source: r.source,
		})),
		tradelines: input.tradelines.map((t) => ({
			tradelineId: t.id,
			creditReportId: t.creditReportId,
			bureau: t.bureau,
			creditorName: t.creditorName,
			accountNumberMasked: maskAccountNumber(t.accountNumber),
			accountType: t.accountType,
			accountStatus: t.accountStatus,
			balance: t.balance,
			highCredit: t.highCredit,
			monthlyPayment: t.monthlyPayment,
			reportedDate: iso(t.reportedDate),
			openedDate: iso(t.openedDate),
			closedDate: iso(t.closedDate),
			notes: t.notes,
		})),
		existingDisputeItems: input.disputeItems.map((d) => ({
			disputeItemId: d.id,
			tradelineId: d.tradelineId,
			bureau: d.bureau,
			status: d.status,
			roundNumber: d.roundNumber,
			reason: d.reason,
			evidenceSummary: d.evidenceSummary,
		})),
	};
	return {
		system: ANALYSIS_SYSTEM_PROMPT,
		user: `Analyze these credit report records and return the JSON described.\n\n${JSON.stringify(payload, null, 2)}`,
	};
}
