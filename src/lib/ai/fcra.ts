import { z } from "zod";

/**
 * Statute allow-list. Every analysis item and letter must use one of these.
 * Sources (Cornell LII):
 *  - https://www.law.cornell.edu/uscode/text/15/1681i
 *  - https://www.law.cornell.edu/uscode/text/15/1681s-2
 *  - https://www.law.cornell.edu/uscode/text/15/1681c
 *  - https://www.law.cornell.edu/uscode/text/15/1681c-2
 *  - https://www.law.cornell.edu/uscode/text/15/1692g
 * CROA §404 (15 U.S.C. §1679b(a)(3)) is the basis for the outcome-guarantee rule:
 *  - https://www.law.cornell.edu/uscode/text/15/1679b
 */
export const FCRA_BASES = {
	FCRA_611: {
		section: "FCRA §611",
		usc: "15 U.S.C. §1681i",
		title:
			"Procedure in case of disputed accuracy. 30-day reinvestigation per (a)(1)(A); up to 15 more days per (a)(1)(B).",
	},
	FCRA_623: {
		section: "FCRA §623",
		usc: "15 U.S.C. §1681s-2",
		title: "Responsibilities of furnishers of information to consumer reporting agencies",
	},
	FCRA_605: {
		section: "FCRA §605",
		usc: "15 U.S.C. §1681c",
		title:
			"Requirements relating to information contained in consumer reports. (a)(4): collection or charged-off accounts older than 7 years.",
	},
	FCRA_605B: {
		section: "FCRA §605B",
		usc: "15 U.S.C. §1681c-2",
		title: "Block of information resulting from identity theft",
	},
	FDCPA_809B: {
		section: "FDCPA §809(b)",
		usc: "15 U.S.C. §1692g(b)",
		title: "Validation of debts, disputed debts",
	},
} as const;

export type FcraBasis = keyof typeof FCRA_BASES;

export const FCRA_BASIS_KEYS = Object.keys(FCRA_BASES) as [FcraBasis, ...FcraBasis[]];

export const fcraBasisSchema = z.enum(FCRA_BASIS_KEYS);

/** Regexes (case-insensitive) matching either the section form or the U.S.C. form. */
export function citationPatterns(basis: FcraBasis): RegExp[] {
	switch (basis) {
		case "FCRA_611":
			return [/§\s*611(?![0-9A-Za-z])|section\s+611(?![0-9A-Za-z])/i, /1681i(?![-\w])/i];
		case "FCRA_623":
			return [/§\s*623(?![0-9A-Za-z])|section\s+623(?![0-9A-Za-z])/i, /1681s-2/i];
		case "FCRA_605":
			return [/§\s*605(?![0-9A-Za-z])|section\s+605(?![0-9A-Za-z])/i, /1681c(?![-\w])/i];
		case "FCRA_605B":
			return [/§\s*605B|section\s+605B/i, /1681c-2/i];
		case "FDCPA_809B":
			return [/§\s*809\s*\(b\)|section\s+809\s*\(b\)/i, /1692g/i];
	}
}

/** Short citation strings the letter may use for a basis. */
export function citationStrings(basis: FcraBasis): string[] {
	const b = FCRA_BASES[basis];
	return [b.section, b.usc];
}
