import { describe, expect, it } from "vitest";
import { agencySchema, agencySlugSchema, clientIntakeSchema, signupSchema } from "../validations";

describe("agencySlugSchema", () => {
	it("accepts valid slugs", () => {
		expect(agencySlugSchema.safeParse("my-agency").success).toBe(true);
		expect(agencySlugSchema.safeParse("agency123").success).toBe(true);
		expect(agencySlugSchema.safeParse("a1b").success).toBe(true);
	});

	it("rejects slugs that are too short (2 chars)", () => {
		expect(agencySlugSchema.safeParse("ab").success).toBe(false);
	});

	it("rejects reserved slugs", () => {
		expect(agencySlugSchema.safeParse("dashboard").success).toBe(false);
		expect(agencySlugSchema.safeParse("admin").success).toBe(false);
		expect(agencySlugSchema.safeParse("login").success).toBe(false);
	});

	it("rejects uppercase slugs", () => {
		expect(agencySlugSchema.safeParse("MyAgency").success).toBe(false);
		expect(agencySlugSchema.safeParse("AGENCY").success).toBe(false);
	});

	it("rejects slugs starting with a hyphen", () => {
		expect(agencySlugSchema.safeParse("-my-agency").success).toBe(false);
	});

	it("rejects slugs ending with a hyphen", () => {
		expect(agencySlugSchema.safeParse("my-agency-").success).toBe(false);
	});
});

describe("agencySchema", () => {
	it("accepts a valid agency with name and slug", () => {
		const result = agencySchema.safeParse({
			name: "Credit Fix Pro",
			slug: "credit-fix-pro",
		});
		expect(result.success).toBe(true);
	});

	it("rejects name that is too short (1 char)", () => {
		const result = agencySchema.safeParse({
			name: "A",
			slug: "valid-slug",
		});
		expect(result.success).toBe(false);
	});

	it("rejects reserved slug in agency", () => {
		const result = agencySchema.safeParse({
			name: "Dashboard Agency",
			slug: "dashboard",
		});
		expect(result.success).toBe(false);
	});
});

describe("clientIntakeSchema", () => {
	it("accepts all valid fields with multiple goals", () => {
		const result = clientIntakeSchema.safeParse({
			firstName: "John",
			lastName: "Doe",
			email: "john@example.com",
			phone: "555-1234",
			goals: ["mortgage", "auto_loan"],
			notes: "Wants to buy a house",
		});
		expect(result.success).toBe(true);
	});

	it("accepts without phone (optional)", () => {
		const result = clientIntakeSchema.safeParse({
			firstName: "Jane",
			lastName: "Doe",
			email: "jane@example.com",
			goals: ["general"],
		});
		expect(result.success).toBe(true);
	});

	it("rejects missing firstName", () => {
		const result = clientIntakeSchema.safeParse({
			lastName: "Doe",
			email: "test@example.com",
			goals: ["general"],
		});
		expect(result.success).toBe(false);
	});

	it("rejects invalid email", () => {
		const result = clientIntakeSchema.safeParse({
			firstName: "John",
			lastName: "Doe",
			email: "not-an-email",
			goals: ["general"],
		});
		expect(result.success).toBe(false);
	});

	it("rejects empty goals array", () => {
		const result = clientIntakeSchema.safeParse({
			firstName: "John",
			lastName: "Doe",
			email: "john@example.com",
			goals: [],
		});
		expect(result.success).toBe(false);
	});

	it("rejects invalid goal value", () => {
		const result = clientIntakeSchema.safeParse({
			firstName: "John",
			lastName: "Doe",
			email: "john@example.com",
			goals: ["invalid_goal"],
		});
		expect(result.success).toBe(false);
	});
});

describe("signupSchema", () => {
	const valid = {
		name: "Credit Fix Pro",
		email: "owner@example.com",
		password: "supersecret",
		slug: "credit-fix-pro",
	};

	function firstIssue(input: Record<string, unknown>, field: string) {
		const result = signupSchema.safeParse(input);
		if (result.success) return undefined;
		return result.error.issues.find((issue) => issue.path[0] === field)?.message;
	}

	it("accepts a valid signup", () => {
		expect(signupSchema.safeParse(valid).success).toBe(true);
	});

	it("rejects an invalid email format", () => {
		expect(firstIssue({ ...valid, email: "foo" }, "email")).toBe("Please enter a valid email");
	});

	it("reports a missing email as required, not as invalid", () => {
		expect(firstIssue({ ...valid, email: "" }, "email")).toBe("Email is required");
		expect(firstIssue({ ...valid, email: "   " }, "email")).toBe("Email is required");
	});

	it("requires an agency name", () => {
		expect(firstIssue({ ...valid, name: "  " }, "name")).toBe("Agency name is required");
	});

	it("uses Agency URL slug wording for slug errors", () => {
		expect(firstIssue({ ...valid, slug: "ab" }, "slug")).toBe(
			"Agency URL slug must be at least 3 characters",
		);
		expect(firstIssue({ ...valid, slug: "admin" }, "slug")).toBe(
			"This agency URL slug is reserved",
		);
	});
});
