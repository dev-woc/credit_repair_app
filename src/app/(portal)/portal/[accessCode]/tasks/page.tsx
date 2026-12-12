import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal/portal-shell";
import { PortalTaskList } from "@/components/portal/portal-task-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPortalSnapshot } from "@/lib/portal-demo";

export default async function PortalTasksPage({
	params,
}: {
	params: Promise<{ accessCode: string }>;
}) {
	const { accessCode } = await params;
	const snapshot = getPortalSnapshot(accessCode);
	if (!snapshot) notFound();

	return (
		<PortalShell snapshot={snapshot} activeSection="tasks">
			<div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
				<Card className="border-border/60 bg-background/80 shadow-md">
					<CardHeader>
						<CardTitle className="text-base">Task queue</CardTitle>
						<CardDescription>
							Open requests show up here first, followed by submitted items waiting on review.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4 text-sm text-muted-foreground">
						<p>Open tasks: {snapshot.tasks.filter((task) => task.status === "open").length}</p>
						<p>
							Submitted tasks: {snapshot.tasks.filter((task) => task.status === "submitted").length}
						</p>
						<p>
							Complete open requests to keep your next dispute round on schedule. Your agency
							reviews submitted items, usually within a few business days.
						</p>
					</CardContent>
				</Card>

				<PortalTaskList tasks={snapshot.tasks} />
			</div>
		</PortalShell>
	);
}
