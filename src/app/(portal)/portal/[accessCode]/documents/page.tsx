import { notFound } from "next/navigation";
import { PortalDocumentList } from "@/components/portal/portal-document-list";
import { PortalShell } from "@/components/portal/portal-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPortalSnapshot } from "@/lib/portal-demo";

export default async function PortalDocumentsPage({
	params,
}: {
	params: Promise<{ accessCode: string }>;
}) {
	const { accessCode } = await params;
	const snapshot = getPortalSnapshot(accessCode);
	if (!snapshot) notFound();

	return (
		<PortalShell snapshot={snapshot} activeSection="documents">
			<div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
				<Card className="border-border/60 bg-background/80 shadow-md">
					<CardHeader>
						<CardTitle className="text-base">Document inbox</CardTitle>
						<CardDescription>
							Requests, receipts, and supporting records for your case.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4 text-sm text-muted-foreground">
						<p>Uploaded: {snapshot.documents.filter((doc) => doc.source === "client").length}</p>
						<p>
							Agency files: {snapshot.documents.filter((doc) => doc.source === "agency").length}
						</p>
						<p>
							Files you upload and documents shared by your agency appear here. Online uploads open
							soon; your agency will contact you with instructions.
						</p>
					</CardContent>
				</Card>

				<PortalDocumentList documents={snapshot.documents} />
			</div>
		</PortalShell>
	);
}
