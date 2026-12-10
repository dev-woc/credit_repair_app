"use client";

import { ClipboardCheck, FileText, Link2, MailWarning, ShieldCheck, Sparkles } from "lucide-react";
import type { ComponentType } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type PortalInviteStatus = "not_invited" | "pending" | "accepted" | "expired" | "revoked";
type PortalTaskStatus = "open" | "submitted" | "approved" | "rejected" | "expired";
type PortalDocumentStatus = "requested" | "uploaded" | "approved" | "rejected";

interface PortalTask {
	id: string;
	title: string;
	status: PortalTaskStatus;
	dueDate?: string;
	updatedAt?: string;
}

interface PortalDocument {
	id: string;
	name: string;
	type: string;
	status: PortalDocumentStatus;
	uploadedAt?: string;
}

interface PortalManagementPanelProps {
	clientName: string;
	portalInviteStatus?: PortalInviteStatus;
	portalAccessUrl?: string;
	portalLastSeenAt?: string;
	openTaskCount?: number;
	overdueTaskCount?: number;
	submittedDocumentCount?: number;
	requestedDocuments?: number;
	tasks?: PortalTask[];
	documents?: PortalDocument[];
}

const inviteLabels: Record<PortalInviteStatus, string> = {
	not_invited: "Not invited",
	pending: "Invite pending",
	accepted: "Portal active",
	expired: "Invite expired",
	revoked: "Invite revoked",
};

const taskLabels: Record<PortalTaskStatus, string> = {
	open: "Open",
	submitted: "Submitted",
	approved: "Approved",
	rejected: "Rejected",
	expired: "Expired",
};

const documentLabels: Record<PortalDocumentStatus, string> = {
	requested: "Requested",
	uploaded: "Uploaded",
	approved: "Approved",
	rejected: "Rejected",
};

function formatDate(value?: string) {
	if (!value) return "TBD";
	return new Date(value).toLocaleDateString();
}

function EmptyState({
	icon: Icon,
	title,
	description,
}: {
	icon: ComponentType<{ className?: string }>;
	title: string;
	description: string;
}) {
	return (
		<div className="rounded-xl border border-dashed bg-muted/20 px-6 py-10 text-center">
			<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-background shadow-sm">
				<Icon className="h-5 w-5 text-muted-foreground" />
			</div>
			<h3 className="font-semibold">{title}</h3>
			<p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">{description}</p>
		</div>
	);
}

function MetricTile({ label, value }: { label: string; value: number | string }) {
	return (
		<div className="rounded-lg border bg-background/70 px-4 py-3 shadow-sm">
			<p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
			<p className="mt-1 text-2xl font-semibold">{value}</p>
		</div>
	);
}

export function PortalManagementPanel({
	clientName,
	portalInviteStatus = "not_invited",
	portalAccessUrl,
	portalLastSeenAt,
	openTaskCount = 0,
	overdueTaskCount = 0,
	submittedDocumentCount = 0,
	requestedDocuments = 0,
	tasks = [],
	documents = [],
}: PortalManagementPanelProps) {
	return (
		<Card className="overflow-hidden">
			<CardHeader className="border-b bg-gradient-to-r from-muted/50 via-background to-muted/30">
				<div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
					<div className="space-y-1">
						<CardTitle className="flex items-center gap-2 text-lg">
							<Sparkles className="h-5 w-5 text-muted-foreground" />
							Client portal management
						</CardTitle>
						<CardDescription>
							Track invite status, tasks, and document submissions for {clientName}.
						</CardDescription>
					</div>
					<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
						<MetricTile label="Open tasks" value={openTaskCount} />
						<MetricTile label="Overdue" value={overdueTaskCount} />
						<MetricTile label="Submitted docs" value={submittedDocumentCount} />
						<MetricTile label="Requested docs" value={requestedDocuments} />
					</div>
				</div>
			</CardHeader>
			<CardContent className="p-6">
				<div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
					<Card className="border-muted/60 bg-muted/15 shadow-none">
						<CardHeader>
							<CardTitle className="text-base">Portal access</CardTitle>
							<CardDescription>
								Invite state and quick access details for the client portal.
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="flex items-center justify-between gap-3">
								<div>
									<p className="text-xs uppercase tracking-wide text-muted-foreground">Status</p>
									<Badge className="mt-2" variant="secondary">
										{inviteLabels[portalInviteStatus]}
									</Badge>
								</div>
								<div className="text-right">
									<p className="text-xs uppercase tracking-wide text-muted-foreground">Last seen</p>
									<p className="mt-2 text-sm font-medium">{formatDate(portalLastSeenAt)}</p>
								</div>
							</div>
							<Separator />
							<div className="space-y-2 text-sm">
								<p className="text-xs uppercase tracking-wide text-muted-foreground">Access URL</p>
								<p className="break-all rounded-md border bg-background px-3 py-2 font-mono text-xs">
									{portalAccessUrl ?? "Pending invite creation"}
								</p>
							</div>
							<div className="flex flex-wrap gap-2">
								<Button variant="outline" size="sm" disabled>
									<Link2 className="mr-2 h-4 w-4" />
									Create invite
								</Button>
								<Button variant="ghost" size="sm" disabled>
									<MailWarning className="mr-2 h-4 w-4" />
									Resend invite
								</Button>
							</div>
						</CardContent>
					</Card>

					<Tabs defaultValue="tasks" className="w-full">
						<TabsList variant="line" className="w-full justify-start overflow-x-auto">
							<TabsTrigger value="tasks" className="px-4">
								Tasks
							</TabsTrigger>
							<TabsTrigger value="documents" className="px-4">
								Documents
							</TabsTrigger>
							<TabsTrigger value="review" className="px-4">
								Review queue
							</TabsTrigger>
						</TabsList>

						<TabsContent value="tasks" className="mt-6">
							<div className="space-y-4">
								{tasks.length === 0 ? (
									<EmptyState
										icon={ClipboardCheck}
										title="No portal tasks yet"
										description="Add client tasks like uploading a utility bill, signing a form, or sending bureau letters once the backend is connected."
									/>
								) : (
									tasks.map((task) => (
										<Card key={task.id} className="shadow-none">
											<CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
												<div>
													<p className="font-medium">{task.title}</p>
													<p className="text-xs text-muted-foreground">
														Due {formatDate(task.dueDate)} · Updated {formatDate(task.updatedAt)}
													</p>
												</div>
												<Badge
													variant={
														task.status === "expired" || task.status === "rejected"
															? "destructive"
															: "secondary"
													}
												>
													{taskLabels[task.status]}
												</Badge>
											</CardContent>
										</Card>
									))
								)}
							</div>
						</TabsContent>

						<TabsContent value="documents" className="mt-6">
							<div className="space-y-4">
								{documents.length === 0 ? (
									<EmptyState
										icon={FileText}
										title="No client submissions yet"
										description="Document uploads and review status will surface here once the portal submission flow is wired in."
									/>
								) : (
									documents.map((document) => (
										<Card key={document.id} className="shadow-none">
											<CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
												<div>
													<p className="font-medium">{document.name}</p>
													<p className="text-xs text-muted-foreground">
														{document.type} · Uploaded {formatDate(document.uploadedAt)}
													</p>
												</div>
												<Badge variant="outline">{documentLabels[document.status]}</Badge>
											</CardContent>
										</Card>
									))
								)}
							</div>
						</TabsContent>

						<TabsContent value="review" className="mt-6">
							<EmptyState
								icon={ShieldCheck}
								title="Review queue is empty"
								description="This area will show pending approvals, rejected uploads, and anything that needs agency review."
							/>
						</TabsContent>
					</Tabs>
				</div>
			</CardContent>
		</Card>
	);
}
