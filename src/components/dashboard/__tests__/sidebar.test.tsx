// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/dashboard/sidebar";

const { signOutMock, pushMock, refreshMock, useAgencyMock } = vi.hoisted(() => ({
	signOutMock: vi.fn(),
	pushMock: vi.fn(),
	refreshMock: vi.fn(),
	useAgencyMock: vi.fn(),
}));

vi.mock("@/lib/auth/client", () => ({ authClient: { signOut: signOutMock } }));

vi.mock("next/navigation", () => ({
	usePathname: () => "/dashboard",
	useRouter: () => ({
		push: pushMock,
		refresh: refreshMock,
		replace: vi.fn(),
		back: vi.fn(),
		forward: vi.fn(),
		prefetch: vi.fn(),
	}),
}));

vi.mock("@/hooks/use-agency", () => ({ useAgency: useAgencyMock }));

function agencyState(overrides: Record<string, unknown> = {}) {
	return {
		agency: { id: "agency-1", name: "Acme Credit" },
		isLoading: false,
		error: null,
		refetch: vi.fn(),
		...overrides,
	};
}

describe("Sidebar", () => {
	beforeEach(() => {
		signOutMock.mockReset().mockResolvedValue({ data: { success: true } });
		pushMock.mockReset();
		refreshMock.mockReset();
		useAgencyMock.mockReset().mockReturnValue(agencyState());
	});

	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	it("gives the mobile menu trigger an accessible name", () => {
		render(<Sidebar />);
		expect(screen.getByRole("button", { name: "Open navigation menu" })).toBeInTheDocument();
	});

	it("signs out from the desktop button and redirects to /login", async () => {
		render(<Sidebar />);
		fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));

		await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
		expect(signOutMock).toHaveBeenCalledTimes(1);
		expect(refreshMock).toHaveBeenCalledTimes(1);
	});

	it("shows a Sign Out button inside the mobile navigation sheet", async () => {
		render(<Sidebar />);
		fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));

		const dialog = await screen.findByRole("dialog", { name: "Navigation menu" });
		const signOut = within(dialog).getByRole("button", { name: "Sign Out" });
		fireEvent.click(signOut);

		await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
		await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
	});

	it("falls back to ScoreOS instead of loading forever when the agency fetch fails", () => {
		useAgencyMock.mockReturnValue(agencyState({ agency: null, isLoading: false, error: "Failed" }));
		render(<Sidebar />);

		expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
		expect(screen.queryByText("Loading agency")).not.toBeInTheDocument();
		// Desktop label, desktop agency fallback, and mobile header fallback.
		expect(screen.getAllByText("ScoreOS").length).toBeGreaterThanOrEqual(2);
	});

	it("shows a loading skeleton while the agency is loading", () => {
		useAgencyMock.mockReturnValue(agencyState({ agency: null, isLoading: true }));
		render(<Sidebar />);

		expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
		expect(screen.getAllByText("Loading agency").length).toBeGreaterThan(0);
	});

	it("still redirects to /login when signOut rejects", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		signOutMock.mockRejectedValue(new Error("network down"));
		render(<Sidebar />);
		fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));

		await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
		expect(refreshMock).toHaveBeenCalledTimes(1);
		expect(errorSpy).toHaveBeenCalled();
	});
});
