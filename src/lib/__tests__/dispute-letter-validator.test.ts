import { describe, expect, it } from "vitest";
import { validateDisputeLetter } from "@/lib/ai/dispute-letter-validator";
import { citationPatterns, FCRA_BASIS_KEYS } from "@/lib/ai/fcra";

const tradeline = {
	accountNumber: "4111222233331234",
	balance: "1500.00",
	highCredit: "2,000",
	monthlyPayment: "75",
	reportedDate: new Date("2024-03-15T00:00:00Z"),
	openedDate: new Date("2019-06-01T00:00:00Z"),
	closedDate: null,
};

const ctx = {
	tradeline,
	fcraBasis: "FCRA_611" as const,
	allowedCitations: [...FCRA_BASIS_KEYS],
};

const clean =
	"Pursuant to 15 U.S.C. §1681i, please reinvestigate the account ending 1234 reporting a balance of $1,500.00 as of 2024-03-15, which we dispute as inaccurate.";

const rules = (text: string, extra: Partial<typeof ctx & { recentLetters: string[] }> = {}) =>
	validateDisputeLetter(text, { ...ctx, ...extra });

describe("validateDisputeLetter", () => {
	it("passes a clean letter with only tradeline-sourced numbers", () => {
		const r = rules(clean);
		expect(r).toEqual({ verdict: "pass", violations: [] });
	});

	it("accepts dates in other formats that match the tradeline", () => {
		const r = rules(`${clean} Opened June 1, 2019 and reported 03/15/2024.`);
		expect(r.verdict).toBe("pass");
	});

	it.each([
		["outcome_guarantee", `${clean} This item will be removed.`],
		["outcome_guarantee", `${clean} Results are guaranteed.`],
		["point_promise", `${clean} Expect +40 points.`],
		["fabricated_specific", `${clean} The balance is $1,234.`],
		["fabricated_specific", `${clean} Account 9999888877776666.`],
		["fabricated_specific", `${clean} Delinquent since January 5, 2021.`],
		["invalid_citation", `${clean} Also under Section 619.`],
	])("rejects: %s", (rule, text) => {
		const r = rules(text);
		expect(r.verdict).toBe("reject");
		const v = r.violations.find((x) => x.rule === rule);
		expect(v).toBeDefined();
		expect(v?.severity).toBe("reject");
	});

	it("rejects a missing basis citation", () => {
		const r = rules("Please reinvestigate this account under the FCRA.");
		expect(r.verdict).toBe("reject");
		expect(r.violations.map((v) => v.rule)).toContain("missing_citation");
	});

	it("flags legal-advice phrasing without rejecting", () => {
		const r = rules(`${clean} You are entitled to a response.`);
		expect(r.verdict).toBe("flag");
		expect(r.violations.map((v) => v.rule)).toEqual(["legal_advice"]);
	});

	it("flags near-duplicate letters", () => {
		const r = rules(clean, { recentLetters: [clean] });
		expect(r.verdict).toBe("flag");
		expect(r.violations[0].rule).toBe("near_duplicate");
	});

	it("does not flag dissimilar letters", () => {
		const r = rules(clean, {
			recentLetters: [
				"A completely different letter about something else entirely with other words.",
			],
		});
		expect(r.verdict).toBe("pass");
	});

	it("gives every violation non-empty matchedText", () => {
		const r = rules(
			"This will be removed, guaranteed, +40 points, $1,234, Section 619. You are entitled to it.",
			{ recentLetters: [] },
		);
		expect(r.violations.length).toBeGreaterThan(5);
		for (const v of r.violations) expect(v.matchedText.length).toBeGreaterThan(0);
	});

	it("accepts the section form of a citation and rejects other bases' sections", () => {
		expect(rules("Under FCRA §611(a)(1)(A) we dispute this.").verdict).toBe("pass");
		const r = rules("Under FCRA §611 and §623 we dispute this.", {
			allowedCitations: ["FCRA_611"],
		});
		expect(r.violations.map((v) => v.rule)).toContain("invalid_citation");
	});
});

describe("citationPatterns", () => {
	it("matches both forms for every basis", () => {
		expect(citationPatterns("FCRA_611").some((p) => p.test("section 611"))).toBe(true);
		expect(citationPatterns("FCRA_611").some((p) => p.test("15 U.S.C. §1681i"))).toBe(true);
		expect(citationPatterns("FCRA_605B").some((p) => p.test("§1681c-2"))).toBe(true);
		expect(citationPatterns("FDCPA_809B").some((p) => p.test("§ 809(b)"))).toBe(true);
	});
});
