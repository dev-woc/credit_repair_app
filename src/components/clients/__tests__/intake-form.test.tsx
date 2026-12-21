// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IntakeForm } from "@/components/clients/intake-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const fetchMock = vi.fn();

beforeEach(() => {
	fetchMock.mockReset();
	vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	push.mockReset();
});

function submit() {
	fireEvent.click(screen.getByRole("button", { name: /create client/i }));
}

function fillValidClient() {
	fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: "Jane" } });
	fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: "Smith" } });
	fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: "jane@example.com" } });
}

describe("IntakeForm", () => {
	it("shows accessible errors for every required field on empty submit and does not call fetch", () => {
		render(<IntakeForm />);
		submit();

		expect(screen.getByText("First name is required")).toBeInTheDocument();
		expect(screen.getByText("Last name is required")).toBeInTheDocument();
		expect(screen.getByText("Email is required")).toBeInTheDocument();
		expect(screen.getByText("At least one goal is required")).toBeInTheDocument();
		expect(fetchMock).not.toHaveBeenCalled();

		const firstName = screen.getByLabelText(/first name/i);
		expect(firstName).toHaveAttribute("aria-invalid", "true");
		expect(firstName).toHaveFocus();
	});

	it("rejects a malformed email and does not call fetch", () => {
		render(<IntakeForm />);
		fillValidClient();
		fireEvent.change(screen.getByLabelText(/^email/i), { target: { value: "not-an-email" } });
		fireEvent.click(screen.getByRole("button", { name: /mortgage/i }));
		submit();

		expect(screen.getByText("Must be a valid email")).toBeInTheDocument();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("toggles aria-pressed on a goal button when clicked", () => {
		render(<IntakeForm />);
		const goalButton = screen.getByRole("button", { name: /mortgage/i });
		expect(goalButton).toHaveAttribute("aria-pressed", "false");

		fireEvent.click(goalButton);
		expect(goalButton).toHaveAttribute("aria-pressed", "true");
	});

	it("exposes the notes textarea via its label", () => {
		render(<IntakeForm />);
		expect(screen.getByLabelText(/internal notes/i)).toBeInTheDocument();
	});

	it("shows a status-coded message when the server returns a non-JSON 500", async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			status: 500,
			json: async () => {
				throw new Error("not json");
			},
		});
		const { toast } = await import("sonner");

		render(<IntakeForm />);
		fillValidClient();
		fireEvent.click(screen.getByRole("button", { name: /mortgage/i }));
		submit();

		await screen.findByRole("button", { name: /create client & generate contract/i });
		const [message] = (toast.error as ReturnType<typeof vi.fn>).mock.calls[0];
		expect(message).toContain("500");
		expect(message).not.toBe("Something went wrong. Please try again.");
	});
});
