import { Activity, CalendarClock, FileText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { PortalSnapshot } from "@/lib/portal-demo";
import { getMaskedAccessCode } from "@/lib/portal-demo";
import { cn } from "@/lib/utils";

interface PortalShellProps {
	snapshot: PortalSnapshot;
	activeSection: "overview" | "tasks" | "documents";
	children: React.ReactNode;
}

const sections = [
	{ key: "overview", href: "", label: "Overview", icon: Activity },
	{ key: "tasks", href: "tasks", label: "Tasks", icon: CalendarClock },
	{ key: "documents", href: "documents", label: "Documents", icon: FileText },
] as const;

export function PortalShell({ snapshot, activeSection, children }: PortalShellProps) {
	const base = `/portal/${encodeURIComponent(snapshot.accessCode)}`;
	return (
		<div className="space-y-6">
			<Card className="overflow-hidden border-border/60 bg-background/85 shadow-xl backdrop-blur">
				<CardContent className="p-0">
					<div className="border-b bg-[linear-gradient(135deg,rgba(15,23,42,0.08),rgba(255,255,255,0))] px-6 py-5">
						<div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
							<div className="space-y-3">
								<div className="flex items-center gap-2">
									<ShieldCheck className="h-5 w-5 text-muted-foreground" />
									<p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
										Client portal
									</p>
								</div>
								<div className="space-y-1">
									<h1 className="text-2xl font-semibold tracking-tight">{snapshot.clientName}</h1>
									<p className="max-w-2xl text-sm text-muted-foreground">{snapshot.nextAction}</p>
								</div>
								<div className="flex flex-wrap items-center gap-2">
									<Badge variant={snapshot.caseStatusTone}>{snapshot.caseStatusLabel}</Badge>
									<Badge variant="outline">Access {getMaskedAccessCode(snapshot.accessCode)}</Badge>
									<Badge variant="secondary">{snapshot.agencyName}</Badge>
									{snapshot.isDemo && <Badge variant="outline">Demo data</Badge>}
								</div>
							</div>
							<div className="grid gap-3 sm:grid-cols-3 lg:min-w-[360px]">
								{[
									{ label: "Progress", value: `${snapshot.progress}%` },
									{
										label: "Open tasks",
										value: snapshot.tasks.filter((item) => item.status === "open").length,
									},
									{ label: "Documents", value: snapshot.documents.length },
								].map((item) => (
									<div key={item.label} className="rounded-xl border bg-card px-4 py-3">
										<p className="text-xs uppercase tracking-wide text-muted-foreground">
											{item.label}
										</p>
										<p className="mt-1 text-2xl font-semibold">{item.value}</p>
									</div>
								))}
							</div>
						</div>
					</div>
					<div className="flex flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
						<div className="flex flex-wrap gap-2">
							{sections.map((section) => {
								const Icon = section.icon;
								const isActive = activeSection === section.key;
								return (
									<Button
										key={section.key}
										asChild
										size="sm"
										variant={isActive ? "default" : "outline"}
										className={cn("rounded-full", isActive && "shadow-sm")}
									>
										<Link
											href={section.href ? `${base}/${section.href}` : base}
											aria-current={isActive ? "page" : undefined}
										>
											<Icon className="h-4 w-4" />
											{section.label}
										</Link>
									</Button>
								);
							})}
						</div>
						<div className="text-sm text-muted-foreground">
							{snapshot.activity[0] ? (
								<p>Latest update: {snapshot.activity[0].title}</p>
							) : (
								<p>No recent activity</p>
							)}
						</div>
					</div>
				</CardContent>
			</Card>

			{children}

			<div className="px-1 pb-4 text-center text-xs text-muted-foreground">
				Your portal is scoped to this case only. Documents and tasks are never shared outside the
				case record.
			</div>
			<Separator />
		</div>
	);
}
