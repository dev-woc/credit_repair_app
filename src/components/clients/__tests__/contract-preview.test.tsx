// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContractPreview } from "@/components/clients/contract-preview";
import type { ClientContract } from "@/types";

const { refreshMock } = vi.hoisted(() => ({ refreshMock: vi.fn() }));

vi.mock("next/navigation", () => ({
	useRouter: () => ({
		refresh: refreshMock,
		push: vi.fn(),
		replace: vi.fn(),
		back: vi.fn(),
		forward: vi.fn(),
		prefetch: vi.fn(),
	}),
}));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const fixture = {
	id: "contract-1",
	clientId: "client-1",
	agencyId: "agency-1",
	status: "pending_signature",
	contractText: "CROA test agreement",
	signedAt: null,
	cancellationDeadline: null,
	cancelledAt: null,
	createdAt: new Date("2026-01-01T00:00:00Z"),
	updatedAt: new Date("2026-01-01T00:00:00Z"),
} as ClientContract;

function mockSignSuccess() {
	const signed = {
		...fixture,
		status: "signed",
		signedAt: new Date().toISOString(),
		cancellationDeadline: new Date().toISOString(),
	};
	const fetchMock = vi.fn().mockResolvedValue({
		ok: true,
		json: async () => ({ contract: signed }),
	});
	vi.stubGlobal("fetch", fetchMock);
	return { fetchMock, signed };
}

describe("ContractPreview", () => {
	beforeEach(() => {
		refreshMock.mockClear();
	});

	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("renders without an onSigned prop", () => {
		render(<ContractPreview clientId="client-1" contract={fixture} />);

		expect(screen.getByText("CROA Client Agreement")).toBeInTheDocument();
		expect(screen.getByText("CROA test agreement")).toBeInTheDocument();
		expect(screen.getByText("Pending Signature")).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Sign Contract" })).toBeInTheDocument();
	});

	it("signs without onSigned, updates the badge and refreshes the router", async () => {
		const { fetchMock } = mockSignSuccess();
		render(<ContractPreview clientId="client-1" contract={fixture} />);

		fireEvent.click(screen.getByRole("button", { name: "Sign Contract" }));

		expect(await screen.findByText("Signed")).toBeInTheDocument();
		expect(fetchMock).toHaveBeenCalledWith("/api/clients/client-1/sign-contract", {
			method: "POST",
		});
		await waitFor(() => expect(refreshMock).toHaveBeenCalledTimes(1));
		expect(screen.queryByRole("button", { name: "Sign Contract" })).not.toBeInTheDocument();
	});

	it("calls onSigned with the updated contract when provided", async () => {
		const { signed } = mockSignSuccess();
		const onSigned = vi.fn();
		render(<ContractPreview clientId="client-1" contract={fixture} onSigned={onSigned} />);

		fireEvent.click(screen.getByRole("button", { name: "Sign Contract" }));

		await waitFor(() => expect(onSigned).toHaveBeenCalledTimes(1));
		expect(onSigned).toHaveBeenCalledWith(signed);
		expect(refreshMock).toHaveBeenCalledTimes(1);
	});
});
