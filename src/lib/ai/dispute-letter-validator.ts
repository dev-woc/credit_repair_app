import type { Tradeline } from "@/types";
import { citationPatterns, FCRA_BASES, type FcraBasis } from "./fcra";

// Rule design: PHASE2_AI_DESIGN.md §4. The outcome-guarantee rule rests on CROA §404
// (15 U.S.C. §1679b(a)(3)): https://www.law.cornell.edu/uscode/text/15/1679b

/**
 * Jaccard similarity at/above which a letter is flagged as a near-duplicate.
 * This is a tunable heuristic, NOT a legal figure.
 */
export const NEAR_DUPLICATE_THRESHOLD = 0.8;
export const SHINGLE_SIZE = 5;

export type ViolationRule =
	| "outcome_guarantee"
	| "point_promise"
	| "fabricated_specific"
	| "missing_citation"
	| "invalid_citation"
	| "legal_advice"
	| "near_duplicate"
	| "malformed_output";

export interface ValidationViolation {
	rule: ViolationRule;
	severity: "reject" | "flag";
	matchedText: string;
}

export interface ValidationResult {
	verdict: "pass" | "flag" | "reject";
	violations: ValidationViolation[];
}

export type TradelineSource = Pick<
	Tradeline,
	"balance" | "highCredit" | "monthlyPayment" | "accountNumber"
> &
	Partial<Pick<Tradeline, "reportedDate" | "openedDate" | "closedDate">>;

export interface ValidationContext {
	tradeline: TradelineSource;
	fcraBasis: FcraBasis;
	allowedCitations: FcraBasis[];
	recentLetters?: string[];
}

const OUTCOME_PATTERNS: RegExp[] = [
	/\bguarantee(?:d|s)?\b/gi,
	/\bwill be (?:removed|deleted)\b/gi,
	/\bpromise/gi,
	/\bwe assure\b/gi,
	/100\s*%/g,
	/\bcertain to\b/gi,
	/\bsure to result in\b/gi,
];

const POINT_PATTERNS: RegExp[] = [
	/[+-]?\d[\d,]*(?:\s*-\s*\d+)?[\s-]*points?\b/gi,
	/\bscore\b\s*(?:(?:increase|improvement|boost|jump|gain)\s*)?(?:of|by|to|above|over|up to)?\s*[+-]?\d+/gi,
	/\b\d+\s+score\b/gi,
];

const LEGAL_ADVICE_PATTERNS: RegExp[] = [/you are entitled to/gi, /you should sue/gi];

const MONTHS: Record<string, string> = {
	jan: "01",
	feb: "02",
	mar: "03",
	apr: "04",
	may: "05",
	jun: "06",
	jul: "07",
	aug: "08",
	sep: "09",
	oct: "10",
	nov: "11",
	dec: "12",
};
const MONTH_RE =
	"(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";

/** Statute numbers that legitimately appear as 4-digit tokens. */
const STATUTE_NUMBERS = new Set(["1681", "1692", "1679"]);

const pad2 = (n: string | number) => String(n).padStart(2, "0");

function collectMatches(text: string, patterns: RegExp[]): string[] {
	const out: string[] = [];
	for (const p of patterns) {
		for (const m of text.matchAll(new RegExp(p.source, p.flags))) {
			if (m[0].trim()) out.push(m[0].trim());
		}
	}
	return out;
}

function isoDate(value: Date | string | null | undefined): string | null {
	if (!value) return null;
	const d = value instanceof Date ? value : new Date(value);
	return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function toNumber(value: string): number | null {
	const n = Number.parseFloat(value.replace(/[$,\s]/g, ""));
	return Number.isFinite(n) ? n : null;
}

function fabricatedSpecifics(text: string, tradeline: TradelineSource): string[] {
	const found: string[] = [];

	const allowedDates = new Set<string>();
	for (const d of [tradeline.reportedDate, tradeline.openedDate, tradeline.closedDate]) {
		const s = isoDate(d);
		if (s) allowedDates.add(s);
	}
	const allowedMonths = new Set([...allowedDates].map((d) => d.slice(0, 7)));
	const allowedYears = new Set([...allowedDates].map((d) => d.slice(0, 4)));

	const allowedAmounts = [tradeline.balance, tradeline.highCredit, tradeline.monthlyPayment]
		.map(toNumber)
		.filter((n): n is number => n !== null);

	const accountDigits = tradeline.accountNumber.replace(/\D/g, "");

	let rest = text;
	const blank = (re: RegExp, check: (m: string[]) => boolean) => {
		rest = rest.replace(new RegExp(re.source, re.flags), (...args: unknown[]) => {
			const m = args.slice(0, -2) as string[];
			if (!check(m)) found.push(m[0]);
			return " ".repeat(m[0].length);
		});
	};

	// Full dates
	blank(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m) => allowedDates.has(`${m[1]}-${m[2]}-${m[3]}`));
	blank(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (m) =>
		allowedDates.has(`${m[3]}-${pad2(m[1])}-${pad2(m[2])}`),
	);
	blank(
		new RegExp(`\\b${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`, "gi"),
		(m) => allowedDates.has(`${m[3]}-${MONTHS[m[1].slice(0, 3).toLowerCase()]}-${pad2(m[2])}`),
	);
	// Month + year
	blank(new RegExp(`\\b${MONTH_RE}\\.?,?\\s+(\\d{4})\\b`, "gi"), (m) =>
		allowedMonths.has(`${m[2]}-${MONTHS[m[1].slice(0, 3).toLowerCase()]}`),
	);
	// Dollar amounts
	blank(/\$\s*\d[\d,]*(?:\.\d+)?/g, (m) => {
		const n = toNumber(m[0]);
		return n !== null && allowedAmounts.some((a) => Math.abs(a - n) < 0.005);
	});
	// Account-number-like tokens (>= 4 digits)
	blank(/\b\d[\d-]*\d\b/g, (m) => {
		const digits = m[0].replace(/\D/g, "");
		if (digits.length < 4) return true;
		if (STATUTE_NUMBERS.has(digits)) return true;
		if (/^(?:19|20)\d{2}$/.test(digits) && allowedYears.has(digits)) return true;
		return accountDigits.length >= 4 && accountDigits.endsWith(digits);
	});

	return found;
}

function citationIdentifiers(basis: FcraBasis): string[] {
	const b = FCRA_BASES[basis];
	const section = b.section.replace(/^.*§\s*/, "").replace(/\(.*$/, "");
	const usc = b.usc.replace(/^.*§\s*/, "").replace(/\(.*$/, "");
	return [section.toLowerCase(), usc.toLowerCase()];
}

function invalidCitations(text: string, allowed: FcraBasis[]): string[] {
	const ok = new Set(allowed.flatMap(citationIdentifiers));
	const found: string[] = [];
	const id = "(\\d+[A-Za-z]?(?:-\\d+)?)";
	const patterns = [
		new RegExp(`§+\\s*${id}`, "g"),
		new RegExp(`\\bsections?\\s+${id}`, "gi"),
		new RegExp(`U\\.?S\\.?C\\.?\\s*(?:§+\\s*)?${id}`, "gi"),
	];
	for (const p of patterns) {
		for (const m of text.matchAll(p)) {
			if (!ok.has(m[1].toLowerCase())) found.push(m[0].trim());
		}
	}
	return found;
}

function shingles(text: string): Set<string> {
	const words = text
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, " ")
		.split(/\s+/)
		.filter(Boolean);
	const out = new Set<string>();
	if (words.length === 0) return out;
	if (words.length <= SHINGLE_SIZE) {
		out.add(words.join(" "));
		return out;
	}
	for (let i = 0; i + SHINGLE_SIZE <= words.length; i++) {
		out.add(words.slice(i, i + SHINGLE_SIZE).join(" "));
	}
	return out;
}

export function jaccardSimilarity(a: string, b: string): number {
	const sa = shingles(a);
	const sb = shingles(b);
	if (sa.size === 0 || sb.size === 0) return 0;
	let inter = 0;
	for (const s of sa) if (sb.has(s)) inter++;
	return inter / (sa.size + sb.size - inter);
}

export function validateDisputeLetter(
	letterText: string,
	context: ValidationContext,
): ValidationResult {
	const violations: ValidationViolation[] = [];
	const add = (rule: ViolationRule, severity: "reject" | "flag", matches: string[]) => {
		for (const matchedText of matches) violations.push({ rule, severity, matchedText });
	};

	add("outcome_guarantee", "reject", collectMatches(letterText, OUTCOME_PATTERNS));
	add("point_promise", "reject", collectMatches(letterText, POINT_PATTERNS));
	add("fabricated_specific", "reject", fabricatedSpecifics(letterText, context.tradeline));

	const patterns = citationPatterns(context.fcraBasis);
	if (!patterns.some((p) => p.test(letterText))) {
		const b = FCRA_BASES[context.fcraBasis];
		add("missing_citation", "reject", [b.usc]);
	}

	const allowed = [...new Set([context.fcraBasis, ...context.allowedCitations])];
	add("invalid_citation", "reject", invalidCitations(letterText, allowed));

	add("legal_advice", "flag", collectMatches(letterText, LEGAL_ADVICE_PATTERNS));

	if (letterText.trim()) {
		for (const prior of context.recentLetters ?? []) {
			if (jaccardSimilarity(letterText, prior) >= NEAR_DUPLICATE_THRESHOLD) {
				add("near_duplicate", "flag", [letterText.trim().slice(0, 80)]);
				break;
			}
		}
	}

	const verdict = violations.some((v) => v.severity === "reject")
		? "reject"
		: violations.length > 0
			? "flag"
			: "pass";
	return { verdict, violations };
}
