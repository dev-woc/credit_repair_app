import { describe, expect, it } from "vitest";
import {
	DEMO_ACCESS_CODE,
	getPortalSnapshot,
	isTaskOverdue,
	type PortalTask,
} from "@/lib/portal-demo";

const NOW = Date.parse("2026-12-12T12:00:00.000Z");
const DAY_MS = 86_400_000;

describe("getPortalSnapshot", () => {
	it("returns null for unknown access codes", () => {
		expect(getPortalSnapshot("anything-at-all-xyz")).toBeNull();
		expect(getPortalSnapshot("")).toBeNull();
	});

	it("returns the demo snapshot for the demo code (case/whitespace insensitive)", () => {
		expect(DEMO_ACCESS_CODE).toBe("demo-portal");
		expect(getPortalSnapshot("demo-portal")).toMatchObject({ isDemo: true });
		expect(getPortalSnapshot("  DEMO-Portal ")).not.toBeNull();
	});

	it("computes dates relative to now", () => {
		const snapshot = getPortalSnapshot("demo-portal", NOW);
		if (!snapshot) throw new Error("expected snapshot");
		expect(Date.parse(snapshot.targetDate)).toBeGreaterThan(NOW);
		const task1 = snapshot.tasks.find((task) => task.id === "task-1");
		if (!task1) throw new Error("expected task-1");
		expect(task1.dueDate).toBe(snapshot.targetDate);
		expect(isTaskOverdue(task1, NOW)).toBe(false);
		for (const doc of snapshot.documents) {
			expect(Date.parse(doc.uploadedAt)).toBeLessThan(NOW);
		}
		for (const entry of snapshot.activity) {
			expect(Date.parse(entry.timestamp)).toBeLessThan(NOW);
		}
	});
});

describe("isTaskOverdue", () => {
	const base: PortalTask = {
		id: "t",
		title: "Task",
		details: "Details",
		status: "open",
		priority: "low",
	};
	const past = new Date(NOW - DAY_MS).toISOString();
	const future = new Date(NOW + DAY_MS).toISOString();

	it("is true for open tasks past their due date", () => {
		expect(isTaskOverdue({ ...base, dueDate: past }, NOW)).toBe(true);
	});

	it("is false for open tasks due in the future or without a due date", () => {
		expect(isTaskOverdue({ ...base, dueDate: future }, NOW)).toBe(false);
		expect(isTaskOverdue(base, NOW)).toBe(false);
	});

	it("is never true for non-open tasks", () => {
		for (const status of ["submitted", "approved", "rejected", "expired"] as const) {
			expect(isTaskOverdue({ ...base, status, dueDate: past }, NOW)).toBe(false);
		}
	});
});
