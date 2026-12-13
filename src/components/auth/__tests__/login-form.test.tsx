// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/components/auth/login-form";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
}));

const fetchMock = vi.fn();

beforeEach(() => {
	push.mockReset();
	fetchMock.mockReset();
	global.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
	cleanup();
});

function submit() {
	fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
}

describe("LoginForm", () => {
	it("shows both required errors on empty submit without calling fetch", () => {
		render(<LoginForm />);
		submit();

		const emailError = screen.getByText("Email is required");
		const passwordError = screen.getByText("Password is required");
		expect(emailError).toHaveAttribute("id", "email-error");
		expect(emailError).toHaveAttribute("role", "alert");
		expect(passwordError).toHaveAttribute("id", "password-error");
		expect(passwordError).toHaveAttribute("role", "alert");

		const email = screen.getByLabelText("Email");
		const password = screen.getByLabelText("Password");
		expect(email).toHaveAttribute("aria-invalid", "true");
		expect(email).toHaveAttribute("aria-describedby", "email-error");
		expect(password).toHaveAttribute("aria-invalid", "true");
		expect(password).toHaveAttribute("aria-describedby", "password-error");

		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("clears the email error as soon as the user types", () => {
		render(<LoginForm />);
		submit();
		expect(screen.getByText("Email is required")).toBeInTheDocument();

		const email = screen.getByLabelText("Email");
		fireEvent.change(email, { target: { value: "a" } });

		expect(screen.queryByText("Email is required")).not.toBeInTheDocument();
		expect(email).not.toHaveAttribute("aria-invalid");
		expect(email).not.toHaveAttribute("aria-describedby");
		expect(screen.getByText("Password is required")).toBeInTheDocument();
	});

	it("rejects an invalid email without calling fetch", () => {
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText("Email"), { target: { value: "foo" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret123" } });
		submit();

		expect(screen.getByText("Please enter a valid email")).toBeInTheDocument();
		expect(screen.queryByText("Password is required")).not.toBeInTheDocument();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("submits valid credentials and redirects to the dashboard", async () => {
		fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret123" } });
		submit();

		await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
		expect(fetchMock).toHaveBeenCalledWith(
			"/api/session/sign-in",
			expect.objectContaining({ method: "POST" }),
		);
	});

	it("shows the server error in the form-level alert when sign-in fails", async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			json: async () => ({ error: "Invalid email or password" }),
		});
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
		fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrong" } });
		submit();

		const formError = await screen.findByText("Invalid email or password");
		expect(formError).toHaveAttribute("id", "form-error");
		expect(formError).toHaveAttribute("role", "alert");
		expect(push).not.toHaveBeenCalled();
		expect(fetchMock).toHaveBeenCalledWith("/api/session/sign-in", expect.anything());
	});
});
