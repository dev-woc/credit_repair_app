import { CheckCircle2, Clock3, FileDown, PencilLine, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { PortalTask } from "@/lib/portal-demo";
import { formatPortalDate, isTaskOverdue } from "@/lib/portal-demo";
import { cn } from "@/lib/utils";

interface PortalTaskListProps {
	tasks: PortalTask[];
	compact?: boolean;
}

const taskStatusLabel: Record<PortalTask["status"], string> = {
	open: "Open",
	submitted: "Submitted",
	approved: "Approved",
	rejected: "Needs update",
	expired: "Expired",
};

const taskStatusVariant: Record<
	PortalTask["status"],
	"default" | "secondary" | "outline" | "destructive"
> = {
	open: "secondary",
	submitted: "outline",
	approved: "default",
	rejected: "destructive",
	expired: "outline",
};

const taskIcons: Record<PortalTask["status"], React.ComponentType<{ className?: string }>> = {
	open: Upload,
	submitted: PencilLine,
	approved: CheckCircle2,
	rejected: FileDown,
	expired: Clock3,
};

export function PortalTaskList({ tasks }: PortalTaskListProps) {
	return (
		<div className="grid gap-4">
			{tasks.length === 0 ? (
				<Card className="border-dashed shadow-none">
					<CardContent className="flex flex-col items-center gap-3 py-12 text-center">
						<Upload className="h-8 w-8 text-muted-foreground" />
						<div className="space-y-1">
							<p className="font-medium">No open tasks</p>
							<p className="max-w-md text-sm text-muted-foreground">
								When your agency requests documents or signatures, they will appear here.
							</p>
						</div>
					</CardContent>
				</Card>
			) : (
				tasks.map((task) => {
					const Icon = taskIcons[task.status];
					const overdue = isTaskOverdue(task);
					return (
						<Card key={task.id} className="shadow-none">
							<CardContent className="p-4">
								<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
									<div className="space-y-2">
										<div className="flex flex-wrap items-center gap-2">
											<div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">
												<Icon className="h-4 w-4 text-muted-foreground" />
											</div>
											<div>
												<p className="font-medium">{task.title}</p>
												<p className="text-sm text-muted-foreground">{task.details}</p>
											</div>
										</div>
										<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
											<Badge variant={taskStatusVariant[task.status]}>
												{taskStatusLabel[task.status]}
											</Badge>
											{overdue && <Badge variant="destructive">Overdue</Badge>}
											<span>Priority {task.priority}</span>
											{task.dueDate && (
												<span className={cn(overdue && "font-medium text-destructive")}>
													Due {formatPortalDate(task.dueDate)}
												</span>
											)}
											{task.documentType && <span>Document: {task.documentType}</span>}
										</div>
										{task.reviewerNote && (
											<p className="text-xs text-muted-foreground">Note: {task.reviewerNote}</p>
										)}
									</div>
									{task.status === "open" && (
										<div className="flex flex-col gap-1 sm:max-w-[220px] sm:items-end sm:self-start sm:text-right">
											<Button variant="outline" size="sm" disabled>
												Upload file
											</Button>
											<p className="text-xs text-muted-foreground">
												Uploads open soon — your agency will contact you with upload instructions.
											</p>
										</div>
									)}
								</div>
							</CardContent>
						</Card>
					);
				})
			)}
		</div>
	);
}
