// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PortalShell } from "@/components/portal/portal-shell";
import { getPortalSnapshot } from "@/lib/portal-demo";

afterEach(() => {
	cleanup();
});

function renderShell() {
	const snapshot = getPortalSnapshot("demo-portal");
	if (!snapshot) throw new Error("demo snapshot missing");
	return render(
		<PortalShell snapshot={snapshot} activeSection="tasks">
			<div />
		</PortalShell>,
	);
}

describe("PortalShell", () => {
	it("links sections to existing routes", () => {
		renderShell();
		expect(screen.getByRole("link", { name: /overview/i })).toHaveAttribute(
			"href",
			"/portal/demo-portal",
		);
		expect(screen.getByRole("link", { name: /tasks/i })).toHaveAttribute(
			"href",
			"/portal/demo-portal/tasks",
		);
		expect(screen.getByRole("link", { name: /documents/i })).toHaveAttribute(
			"href",
			"/portal/demo-portal/documents",
		);
	});

	it("marks the active section with aria-current", () => {
		renderShell();
		expect(screen.getByRole("link", { name: /tasks/i })).toHaveAttribute("aria-current", "page");
		expect(screen.getByRole("link", { name: /overview/i })).not.toHaveAttribute("aria-current");
	});

	it("renders exactly one h1 and the demo data badge", () => {
		renderShell();
		expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
		expect(screen.getByText("Demo data")).toBeVisible();
	});
});
