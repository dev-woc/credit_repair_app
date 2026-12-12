import { ShieldAlert } from "lucide-react";
import { notFound } from "next/navigation";
import { PortalDocumentList } from "@/components/portal/portal-document-list";
import { PortalShell } from "@/components/portal/portal-shell";
import { PortalTaskList } from "@/components/portal/portal-task-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatPortalDate, getPortalSnapshot } from "@/lib/portal-demo";

export default async function PortalOverviewPage({
	params,
}: {
	params: Promise<{ accessCode: string }>;
}) {
	const { accessCode } = await params;
	const snapshot = getPortalSnapshot(accessCode);
	if (!snapshot) notFound();

	const openTasks = snapshot.tasks.filter((task) => task.status === "open");
	const submittedCount = snapshot.tasks.filter((task) => task.status === "submitted").length;

	return (
		<PortalShell snapshot={snapshot} activeSection="overview">
			<div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
				<div className="space-y-6">
					<Card className="border-border/60 bg-background/80 shadow-md">
						<CardHeader>
							<CardTitle className="text-base">Open tasks</CardTitle>
							<CardDescription>
								These are the items currently blocking the next filing or review step.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							{openTasks.length > 0 ? (
								<PortalTaskList tasks={openTasks} compact />
							) : (
								<p className="text-sm text-muted-foreground">
									You&apos;re all caught up. No open requests right now.
								</p>
							)}
							{submittedCount > 0 ? (
								<p className="text-sm text-muted-foreground">
									{submittedCount} submitted {submittedCount === 1 ? "item" : "items"} waiting on
									agency review.
								</p>
							) : null}
						</CardContent>
					</Card>

					<Card className="border-border/60 bg-background/80 shadow-md">
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-base">
								<ShieldAlert className="h-4 w-4 text-muted-foreground" />
								What happens next
							</CardTitle>
							<CardDescription>{snapshot.nextAction}</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3 text-sm text-muted-foreground">
							<ol className="list-decimal space-y-1 pl-5">
								<li>Upload the requested file.</li>
								<li>Your agency reviews it and marks the request complete.</li>
								<li>Your next letter or follow-up is prepared.</li>
							</ol>
							<Separator />
							<p className="text-foreground">
								Current target date: {formatPortalDate(snapshot.targetDate)}
							</p>
						</CardContent>
					</Card>
				</div>

				<Card className="h-fit border-border/60 bg-background/80 shadow-md">
					<CardHeader>
						<CardTitle className="text-base">Recent documents</CardTitle>
						<CardDescription>Uploaded files and agency notes for your case.</CardDescription>
					</CardHeader>
					<CardContent>
						<PortalDocumentList documents={snapshot.documents.slice(0, 2)} />
					</CardContent>
				</Card>
			</div>
		</PortalShell>
	);
}
