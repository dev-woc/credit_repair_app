import { describe, expect, it, vi } from "vitest";
import { AiConfigError, type ClaudeClient, createClaudeClient } from "@/lib/ai/client";
import {
	AnalysisParseError,
	analyzeDisputes,
	generateDisputeLetterWithAi,
	toDisputeLetterInsert,
} from "@/lib/ai/dispute-agent";
import { FCRA_BASES, FCRA_BASIS_KEYS } from "@/lib/ai/fcra";
import { ANALYSIS_SYSTEM_PROMPT, buildAnalysisPrompt } from "@/lib/ai/prompts/analysis";
import {
	ACCOUNT_NUMBER_PLACEHOLDER,
	buildLetterPrompt,
	fillAccountNumberPlaceholder,
	LETTER_SYSTEM_PROMPT,
	PROHIBITED_PHRASES,
} from "@/lib/ai/prompts/letter";
import type { Agency, Client, CreditReport, DisputeItem, Tradeline } from "@/types";

const TL_ID = "11111111-1111-4111-8111-111111111111";
const DI_ID = "22222222-2222-4222-8222-222222222222";

const tradeline = {
	id: TL_ID,
	creditReportId: "33333333-3333-4333-8333-333333333333",
	bureau: "experian",
	creditorName: "Acme Bank",
	accountNumber: "4111222233331234",
	accountType: "credit_card",
	accountStatus: "charged_off",
	balance: "1500.00",
	highCredit: "2000",
	monthlyPayment: "75",
	reportedDate: new Date("2024-03-15T00:00:00Z"),
	openedDate: new Date("2019-06-01T00:00:00Z"),
	closedDate: null,
	notes: "",
} as unknown as Tradeline;

const disputeItem = {
	id: DI_ID,
	tradelineId: TL_ID,
	bureau: "experian",
	status: "identified",
	roundNumber: 1,
	reason: "Balance inaccurate",
	evidenceSummary: "",
	dueDate: null,
} as unknown as DisputeItem;

const client = { id: "c1", firstName: "Jane", lastName: "Doe" } as unknown as Client;
const agency = { name: "Fix Co" } as unknown as Agency;

const analysisInput = {
	client,
	tradelines: [tradeline],
	creditReports: [] as CreditReport[],
	disputeItems: [disputeItem],
};

function fake(texts: string[]): ClaudeClient & { complete: ReturnType<typeof vi.fn> } {
	let i = 0;
	return {
		complete: vi.fn(async () => ({
			text: texts[Math.min(i++, texts.length - 1)],
			stopReason: "end_turn",
			usage: {},
			model: "fake-model",
		})),
	};
}

const goodItem = {
	tradelineId: TL_ID,
	disputeItemId: DI_ID,
	priorityRank: 1,
	fcraBasis: "FCRA_611",
	strategy: "factual",
	reason: "Balance mismatch",
	removalProbability: "medium",
	estimatedScoreImpact: "10-30 points",
	rationale: "Because.",
};

describe("analyzeDisputes", () => {
	it("throws AnalysisParseError on malformed JSON, with raw text", async () => {
		const c = fake(["not json at all"]);
		const err = await analyzeDisputes(analysisInput, { client: c }).catch((e) => e);
		expect(err).toBeInstanceOf(AnalysisParseError);
		expect(err.rawText).toBe("not json at all");
	});

	it("throws AnalysisParseError on schema failure (bad basis)", async () => {
		const bad = JSON.stringify({ items: [{ ...goodItem, fcraBasis: "FCRA_619" }], summary: "x" });
		await expect(analyzeDisputes(analysisInput, { client: fake([bad]) })).rejects.toBeInstanceOf(
			AnalysisParseError,
		);
	});

	it("filters unknown IDs, sorts by rank, and strips code fences", async () => {
		const reply = `\`\`\`json\n${JSON.stringify({
			items: [
				{ ...goodItem, priorityRank: 2 },
				{ ...goodItem, tradelineId: "99999999-9999-4999-8999-999999999999", priorityRank: 1 },
				{ ...goodItem, priorityRank: 1, disputeItemId: undefined },
			],
			summary: "s",
		})}\n\`\`\``;
		const res = await analyzeDisputes(analysisInput, { client: fake([reply]) });
		expect(res.items.map((i) => i.priorityRank)).toEqual([1, 2]);
		expect(res.items.every((i) => i.tradelineId === TL_ID)).toBe(true);
		expect(res.droppedUnknownIds).toHaveLength(1);
	});

	it("accepts an empty items list", async () => {
		const res = await analyzeDisputes(analysisInput, {
			client: fake(['{"items":[],"summary":"nothing disputable"}']),
		});
		expect(res.items).toEqual([]);
		expect(res.summary).toBe("nothing disputable");
	});

	it("masks account numbers and sends no SSN/DOB", () => {
		const { user } = buildAnalysisPrompt(analysisInput);
		expect(user).toContain("****1234");
		expect(user).not.toContain("4111222233331234");
		expect(user).not.toMatch(/ssn|dateOfBirth|dob/i);
	});
});

const cleanLetter =
	"Pursuant to 15 U.S.C. §1681i, please reinvestigate the Acme Bank account ending 1234 reporting a balance of $1,500.00, which we dispute as inaccurate.";
const wrap = (letter: string, rationale = "why") =>
	`<letter>${letter}</letter><rationale>${rationale}</rationale>`;

const letterInput = {
	agency,
	client,
	disputeItem,
	tradeline,
	analysis: { fcraBasis: "FCRA_611" as const, reason: "Balance inaccurate" },
	priorLetters: [],
	uniquenessSeed: "seed-1",
};

describe("generateDisputeLetterWithAi", () => {
	it("passes a clean first draft in one attempt", async () => {
		const c = fake([wrap(cleanLetter)]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(r.status).toBe("draft");
		expect(r.attempts).toHaveLength(1);
		expect(r.rationale).toBe("why");
	});

	it("retries once after a rejected draft and keeps the rejected attempt", async () => {
		const c = fake([wrap(`${cleanLetter} This will be removed.`), wrap(cleanLetter)]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(r.status).toBe("draft");
		expect(r.attempts).toHaveLength(2);
		expect(r.attempts[0].validation.verdict).toBe("reject");
		expect(r.attempts[0].letterText).toContain("will be removed");
		expect(r.validation.verdict).toBe("pass");
		const secondCall = c.complete.mock.calls[1][0];
		expect(secondCall.messages).toHaveLength(3);
		expect(secondCall.messages[2].content).toContain("will be removed");
	});

	it("needs_manual_draft when both attempts are rejected", async () => {
		const bad = wrap(`${cleanLetter} Guaranteed result.`);
		const c = fake([bad, bad]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(r.status).toBe("needs_manual_draft");
		expect(r.attempts).toHaveLength(2);
		expect(c.complete).toHaveBeenCalledTimes(2);
	});

	it("treats output without <letter> as a rejected attempt", async () => {
		const c = fake(["just prose", wrap(cleanLetter)]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(r.attempts[0].validation.violations[0].rule).toBe("malformed_output");
		expect(r.status).toBe("draft");
	});

	it("flagged letter is a draft with validationFlags in metadata", async () => {
		const c = fake([wrap(`${cleanLetter} You are entitled to a prompt response.`)]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(r.status).toBe("draft");
		expect(r.validation.verdict).toBe("flag");

		const insert = toDisputeLetterInsert(r, {
			agencyId: "a1",
			clientId: "c1",
			disputeItem: { id: DI_ID, bureau: "transunion", status: "identified", roundNumber: 1 },
			fcraBasis: "FCRA_611",
			uniquenessSeed: "seed-1",
		});
		expect(insert.status).toBe("draft");
		expect(insert.type).toBe("initial");
		expect(insert.recipientName).toBe("TransUnion");
		const meta = JSON.parse(insert.metadata as string);
		expect(meta.source).toBe("ai");
		expect(meta.model).toBe("fake-model");
		expect(meta.fcraBasis).toBe("FCRA_611");
		expect(meta.validationFlags).toHaveLength(1);
		expect(meta.validationFlags[0].rule).toBe("legal_advice");
		expect(meta.attempts).toHaveLength(1);
		expect(meta.uniquenessSeed).toBe("seed-1");
	});

	it("persists needs_manual_draft status and rejected attempts", async () => {
		const bad = wrap(`${cleanLetter} Guaranteed.`);
		const r = await generateDisputeLetterWithAi(letterInput, { client: fake([bad, bad]) });
		const insert = toDisputeLetterInsert(r, {
			agencyId: "a1",
			clientId: "c1",
			disputeItem: { id: DI_ID, bureau: "experian", status: "responded", roundNumber: 2 },
			fcraBasis: "FCRA_611",
			uniquenessSeed: "s",
		});
		expect(insert.status).toBe("needs_manual_draft");
		expect(insert.type).toBe("follow_up");
		expect(JSON.parse(insert.metadata as string).attempts).toHaveLength(2);
	});
});

describe("config and prompts", () => {
	it("missing API key throws AiConfigError via the real client", async () => {
		const prev = process.env.ANTHROPIC_API_KEY;
		process.env.ANTHROPIC_API_KEY = "";
		try {
			const real = createClaudeClient({ fetchImpl: vi.fn() as never });
			await expect(analyzeDisputes(analysisInput, { client: real })).rejects.toBeInstanceOf(
				AiConfigError,
			);
		} finally {
			if (prev === undefined) delete process.env.ANTHROPIC_API_KEY;
			else process.env.ANTHROPIC_API_KEY = prev;
		}
	});

	it("system prompts contain the prohibited phrases and all allow-list citations", () => {
		for (const phrase of PROHIBITED_PHRASES) expect(LETTER_SYSTEM_PROMPT).toContain(phrase);
		for (const key of FCRA_BASIS_KEYS) {
			const b = FCRA_BASES[key];
			expect(LETTER_SYSTEM_PROMPT).toContain(b.section);
			expect(LETTER_SYSTEM_PROMPT).toContain(b.usc);
			expect(ANALYSIS_SYSTEM_PROMPT).toContain(key);
			expect(ANALYSIS_SYSTEM_PROMPT).toContain(b.usc);
		}
		expect(LETTER_SYSTEM_PROMPT).toContain("<letter>");
		expect(LETTER_SYSTEM_PROMPT).toContain("<rationale>");
	});
});

describe("letter prompt PII", () => {
	const FULL = "4111222233331234";
	const withPlaceholder = `Pursuant to 15 U.S.C. §1681i, please reinvestigate account ${ACCOUNT_NUMBER_PLACEHOLDER} at Acme Bank reporting a balance of $1,500.00, which we dispute as inaccurate.`;

	it("never puts the full account number in the prompt", () => {
		const { system, user } = buildLetterPrompt(letterInput);
		expect(user).not.toContain(FULL);
		expect(system).not.toContain(FULL);
		const all = JSON.stringify({ system, user });
		for (let i = 0; i + 5 <= FULL.length; i++) {
			expect(all).not.toContain(FULL.slice(i, i + 5));
		}
		expect(user).toContain("****1234");
		expect(user).toContain("{{ACCOUNT_NUMBER}}");
	});

	it("fills the placeholder after generation without sending the number to the model", async () => {
		const c = fake([wrap(withPlaceholder)]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(r.status).toBe("draft");
		expect(r.letterText).toContain(FULL);
		expect(r.letterText).not.toContain(ACCOUNT_NUMBER_PLACEHOLDER);
		expect(JSON.stringify(c.complete.mock.calls)).not.toContain(FULL);
	});

	it("does not leak the number on the retry path", async () => {
		const c = fake([wrap(`${withPlaceholder} Guaranteed results.`), wrap(withPlaceholder)]);
		const r = await generateDisputeLetterWithAi(letterInput, { client: c });
		expect(c.complete).toHaveBeenCalledTimes(2);
		expect(JSON.stringify(c.complete.mock.calls[1])).not.toContain(FULL);
		expect(r.letterText).toContain(FULL);
	});

	it("fillAccountNumberPlaceholder handles multiple and empty values", () => {
		const t = `a ${ACCOUNT_NUMBER_PLACEHOLDER} b ${ACCOUNT_NUMBER_PLACEHOLDER}`;
		expect(fillAccountNumberPlaceholder(t, " 123 ")).toBe("a 123 b 123");
		expect(fillAccountNumberPlaceholder(t, "")).toBe("a  b ");
		expect(fillAccountNumberPlaceholder("none", "123")).toBe("none");
	});
});
