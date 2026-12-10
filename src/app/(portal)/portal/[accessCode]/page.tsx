import { Activity, CalendarClock, FileText, ShieldAlert, Sparkles } from "lucide-react";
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
	const openTasks = snapshot.tasks.filter((task) => task.status === "open");
	const submittedTasks = snapshot.tasks.filter((task) => task.status === "submitted");

	return (
		<PortalShell snapshot={snapshot} activeSection="overview">
			<div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
				<div className="space-y-6">
					<Card className="border-border/60 bg-background/80 shadow-md">
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-base">
								<Sparkles className="h-4 w-4 text-muted-foreground" />
								Case snapshot
							</CardTitle>
							<CardDescription>
								A concise view of what is happening right now inside your case.
							</CardDescription>
						</CardHeader>
						<CardContent className="grid gap-4 sm:grid-cols-3">
							{[
								{ label: "Open tasks", value: openTasks.length, icon: CalendarClock },
								{ label: "Waiting review", value: submittedTasks.length, icon: FileText },
								{ label: "Progress", value: `${snapshot.progress}%`, icon: Activity },
							].map((item) => {
								const Icon = item.icon;
								return (
									<div key={item.label} className="rounded-xl border bg-card p-4">
										<div className="flex items-center justify-between">
											<p className="text-xs uppercase tracking-wide text-muted-foreground">
												{item.label}
											</p>
											<Icon className="h-4 w-4 text-muted-foreground" />
										</div>
										<p className="mt-2 text-3xl font-semibold">{item.value}</p>
									</div>
								);
							})}
						</CardContent>
					</Card>

					<Card className="border-border/60 bg-background/80 shadow-md">
						<CardHeader>
							<CardTitle className="text-base">Open tasks</CardTitle>
							<CardDescription>
								These are the items currently blocking the next filing or review step.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<PortalTaskList tasks={snapshot.tasks.slice(0, 2)} compact />
						</CardContent>
					</Card>
				</div>

				<div className="space-y-6">
					<Card className="border-border/60 bg-background/80 shadow-md">
						<CardHeader>
							<CardTitle className="flex items-center gap-2 text-base">
								<ShieldAlert className="h-4 w-4 text-muted-foreground" />
								What happens next
							</CardTitle>
							<CardDescription>
								Your agency is waiting on one more document before the next dispute round goes out.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3 text-sm text-muted-foreground">
							<p>1. Upload the requested file.</p>
							<p>2. Agency reviews and marks the request complete.</p>
							<p>3. The next letter or follow-up is generated automatically.</p>
							<Separator />
							<p className="text-foreground">
								Current target date: {formatPortalDate("2026-04-02T00:00:00.000Z")}
							</p>
						</CardContent>
					</Card>

					<Card className="border-border/60 bg-background/80 shadow-md">
						<CardHeader>
							<CardTitle className="text-base">Recent documents</CardTitle>
							<CardDescription>
								Uploaded files and agency notes tied to this portal.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<PortalDocumentList documents={snapshot.documents.slice(0, 2)} />
						</CardContent>
					</Card>
				</div>
			</div>
		</PortalShell>
	);
}
