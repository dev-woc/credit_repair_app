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

function submit() {
	fireEvent.click(screen.getByRole("button", { name: /create account/i }));
}

function type(label: string, value: string) {
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function expectFieldError(label: string, message: string) {
	const input = screen.getByLabelText(label);
	expect(input).toHaveAttribute("aria-invalid", "true");
	const describedBy = input.getAttribute("aria-describedby");
	expect(describedBy).toBeTruthy();
	const errorEl = document.getElementById(describedBy as string);
	expect(errorEl).not.toBeNull();
	expect(errorEl).toHaveTextContent(message);
	expect(errorEl).toHaveAttribute("role", "alert");
}

function expectNoFieldError(label: string) {
	const input = screen.getByLabelText(label);
	expect(input).not.toHaveAttribute("aria-invalid");
	expect(input).not.toHaveAttribute("aria-describedby");
}

function signUpCalls() {
	return fetchMock.mock.calls.filter(([url]) => String(url).includes("/api/session/sign-up"));
}

describe("SignupForm", () => {
	it("shows accessible errors for every field on empty submit and does not call sign-up", () => {
		render(<SignupForm />);
		submit();

		expectFieldError("Agency Name", "Agency name is required");
		expectFieldError("Email", "Email is required");
		expectFieldError("Password", "Password must be at least 8 characters");
		expectFieldError("Username", "Username must be at least 3 characters");
		expect(signUpCalls()).toHaveLength(0);
	});

	it("clears the stale username error once a valid, available username is typed", async () => {
		render(<SignupForm />);
		submit();
		expect(screen.getByText("Username must be at least 3 characters")).toBeInTheDocument();

		type("Username", "qa-test-slug-zz");
		expect(screen.queryByText("Username must be at least 3 characters")).not.toBeInTheDocument();

		await waitFor(() =>
			expect(fetchMock).toHaveBeenCalledWith("/api/agencies/check-slug?slug=qa-test-slug-zz"),
		);
		await waitFor(() => expect(screen.getByLabelText("Username is available")).toBeInTheDocument());

		expect(document.getElementById("slug-error")).toBeNull();
		expect(screen.queryAllByRole("alert").some((el) => el.id === "slug-error")).toBe(false);
		expectNoFieldError("Username");
	});

	it("shows the real reason for an invalid username typed after submit", () => {
		render(<SignupForm />);
		submit();

		type("Username", "ab!");
		expectFieldError(
			"Username",
			"Username can only use lowercase letters, numbers and hyphens, and can't start or end with a hyphen",
		);
		expect(screen.queryByText("Username must be at least 3 characters")).not.toBeInTheDocument();
	});

	it("removes name and email errors as soon as they are fixed", () => {
		render(<SignupForm />);
		submit();
		expectFieldError("Agency Name", "Agency name is required");
		expectFieldError("Email", "Email is required");

		type("Agency Name", "Credit Fix Pro");
		expectNoFieldError("Agency Name");
		expect(screen.queryByText("Agency name is required")).not.toBeInTheDocument();

		type("Email", "owner@example.com");
		expectNoFieldError("Email");
		expect(screen.queryByText("Email is required")).not.toBeInTheDocument();
		// Untouched fields keep their errors.
		expectFieldError("Password", "Password must be at least 8 characters");
	});

	it("rejects a malformed email on submit", () => {
		render(<SignupForm />);
		type("Email", "foo");
		submit();
		expectFieldError("Email", "Please enter a valid email");
	});

	it("shows the check-failed message instead of a server error on 5xx", async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			status: 500,
			json: async () => ({ available: false, error: "connect ECONNREFUSED 127.0.0.1:5432" }),
		});
		render(<SignupForm />);
		type("Username", "qa-test-slug-zz");

		await waitFor(() => expectFieldError("Username", "Couldn't check availability right now"));
		expect(screen.queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
		expect(screen.queryByLabelText("Username is available")).not.toBeInTheDocument();
	});

	it("submits valid data to sign-up and redirects to the dashboard", async () => {
		render(<SignupForm />);
		type("Agency Name", "Credit Fix Pro");
		type("Email", "owner@example.com");
		type("Password", "supersecret");
		type("Username", "credit-fix-pro");
		submit();

		await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
		const [[url, init]] = signUpCalls();
		expect(url).toBe("/api/session/sign-up");
		expect(JSON.parse(init.body)).toEqual({
			email: "owner@example.com",
			password: "supersecret",
			name: "Credit Fix Pro",
			slug: "credit-fix-pro",
		});
	});
});
