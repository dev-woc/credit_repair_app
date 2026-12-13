// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignupForm } from "@/components/auth/signup-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const fetchMock = vi.fn();

beforeEach(() => {
	fetchMock.mockReset();
	fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ available: true }) });
	vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	push.mockReset();
});

function type(label: string, value: string) {
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function signUpCalls() {
	return fetchMock.mock.calls.filter(([url]) => String(url).includes("/api/session/sign-up"));
}

describe("SignupForm trimming", () => {
	it("sends trimmed email and name in the sign-up request body", async () => {
		render(<SignupForm />);

		type("Agency Name", "  Acme Credit  ");
		type("Email", "  owner@example.com  ");
		type("Password", "supersecret123");
		type("Agency URL slug", "qa-test-slug-zz");

		fireEvent.click(screen.getByRole("button", { name: /create account/i }));

		await waitFor(() => expect(signUpCalls()).toHaveLength(1));

		const [, init] = signUpCalls()[0];
		const body = JSON.parse((init as RequestInit).body as string);
		expect(body.email).toBe("owner@example.com");
		expect(body.name).toBe("Acme Credit");
		expect(body.password).toBe("supersecret123");
		expect(body.slug).toBe("qa-test-slug-zz");

		await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
	});
});
