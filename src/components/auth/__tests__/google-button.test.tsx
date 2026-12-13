// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoogleButton } from "@/components/auth/google-button";

const { social, toastError } = vi.hoisted(() => ({
	social: vi.fn(),
	toastError: vi.fn(),
}));

vi.mock("@/lib/auth/client", () => ({
	authClient: { signIn: { social } },
}));

vi.mock("sonner", () => ({
	toast: { error: toastError },
}));

beforeEach(() => {
	social.mockReset();
	toastError.mockReset();
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

function clickGoogle() {
	fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));
}

describe("GoogleButton", () => {
	it("shows a toast and re-enables the button when sign-in throws", async () => {
		social.mockRejectedValue(new Error("network down"));
		render(<GoogleButton />);
		clickGoogle();

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith("Google sign-in is unavailable, try email"),
		);
		expect(screen.getByRole("button", { name: /continue with google/i })).toBeEnabled();
	});

	it("shows a toast when sign-in resolves with an error", async () => {
		social.mockResolvedValue({ data: null, error: { message: "provider not configured" } });
		render(<GoogleButton />);
		clickGoogle();

		await waitFor(() =>
			expect(toastError).toHaveBeenCalledWith("Google sign-in is unavailable, try email"),
		);
		expect(screen.getByRole("button", { name: /continue with google/i })).toBeEnabled();
	});

	it("does not toast on success", async () => {
		social.mockResolvedValue({ data: { url: "https://example.com" }, error: null });
		render(<GoogleButton />);
		clickGoogle();

		await waitFor(() => expect(social).toHaveBeenCalled());
		expect(toastError).not.toHaveBeenCalled();
	});
});
