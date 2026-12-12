// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PortalTaskList } from "@/components/portal/portal-task-list";
import type { PortalTask } from "@/lib/portal-demo";

afterEach(() => {
	cleanup();
});

const DAY_MS = 86_400_000;

function makeTask(overrides: Partial<PortalTask> = {}): PortalTask {
	return {
		id: "task-x",
		title: "Upload proof of address",
		details: "Utility bill needed.",
		status: "open",
		dueDate: new Date(Date.now() + 5 * DAY_MS).toISOString(),
		priority: "high",
		...overrides,
	};
}

describe("PortalTaskList", () => {
	it("renders a disabled upload button with helper text for open tasks", () => {
		render(<PortalTaskList tasks={[makeTask()]} />);
		expect(screen.getByRole("button", { name: /upload file/i })).toBeDisabled();
		expect(screen.getByText(/uploads open soon/i)).toBeInTheDocument();
	});

	it("does not render a View task button or any enabled button", () => {
		render(
			<PortalTaskList
				tasks={[
					makeTask(),
					makeTask({ id: "task-y", status: "submitted", dueDate: undefined }),
					makeTask({ id: "task-z", status: "approved", dueDate: undefined }),
				]}
			/>,
		);
		expect(screen.queryByRole("button", { name: /view task/i })).not.toBeInTheDocument();
		const buttons = screen.getAllByRole("button");
		expect(buttons).toHaveLength(1);
		for (const button of buttons) {
			expect(button).toBeDisabled();
		}
	});

	it("shows an Overdue badge only for open tasks past their due date", () => {
		const { rerender } = render(
			<PortalTaskList
				tasks={[makeTask({ dueDate: new Date(Date.now() - 2 * DAY_MS).toISOString() })]}
			/>,
		);
		expect(screen.getByText("Overdue")).toBeInTheDocument();

		rerender(<PortalTaskList tasks={[makeTask()]} />);
		expect(screen.queryByText("Overdue")).not.toBeInTheDocument();
	});

	it("keeps the empty state", () => {
		render(<PortalTaskList tasks={[]} />);
		expect(screen.getByText("No open tasks")).toBeInTheDocument();
	});
});
