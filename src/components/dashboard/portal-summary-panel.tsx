import { Globe2, Inbox, MailCheck, Users2 } from "lucide-react";
import { StatsCard } from "@/components/dashboard/stats-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface PortalSummaryPanelProps {
	invitesSent?: number;
	activePortals?: number;
	openTasks?: number;
	documentSubmissions?: number;
	reviewQueue?: Array<{
		id: string;
		clientName: string;
		type: string;
		status: string;
		dueDate?: string;
	}>;
}

function EmptyState() {
	return (
		<div className="rounded-xl border border-dashed bg-muted/20 px-6 py-10 text-center">
			<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-background shadow-sm">
				<Globe2 className="h-5 w-5 text-muted-foreground" />
			</div>
			<h3 className="font-semibold">No portal activity yet</h3>
			<p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
				Portal invites, client uploads, and review work will appear here once the client portal is
				wired in.
			</p>
		</div>
	);
}

export function PortalSummaryPanel({
	invitesSent = 0,
	activePortals = 0,
	openTasks = 0,
	documentSubmissions = 0,
	reviewQueue = [],
}: PortalSummaryPanelProps) {
	return (
		<Card className="overflow-hidden">
			<CardHeader className="border-b bg-gradient-to-r from-muted/50 via-background to-muted/30">
				<div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<CardTitle className="flex items-center gap-2 text-base">
							<Inbox className="h-5 w-5 text-muted-foreground" />
							Client portal
						</CardTitle>
						<CardDescription>
							Invite and submission activity across the current agency.
						</CardDescription>
					</div>
					<Badge variant="outline">Phase 3</Badge>
				</div>
			</CardHeader>
			<CardContent className="space-y-6 p-6">
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<StatsCard title="Invites sent" value={invitesSent} icon={MailCheck} />
					<StatsCard title="Active portals" value={activePortals} icon={Globe2} />
					<StatsCard title="Open tasks" value={openTasks} icon={Users2} />
					<StatsCard title="Submissions" value={documentSubmissions} icon={Inbox} />
				</div>

				<Separator />

				{reviewQueue.length === 0 ? (
					<EmptyState />
				) : (
					<div className="grid gap-4">
						{reviewQueue.map((item) => (
							<Card key={item.id} className="shadow-none">
								<CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
									<div className="space-y-1">
										<p className="font-medium">{item.clientName}</p>
										<p className="text-sm text-muted-foreground">
											{item.type} · {item.status}
											{item.dueDate ? ` · Due ${new Date(item.dueDate).toLocaleDateString()}` : ""}
										</p>
									</div>
									<Badge variant="secondary">Review</Badge>
								</CardContent>
							</Card>
						))}
					</div>
				)}
			</CardContent>
		</Card>
	);
}
