import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PortalDocument } from "@/lib/portal-demo";
import { formatPortalDate } from "@/lib/portal-demo";

interface PortalDocumentListProps {
	documents: PortalDocument[];
}

const documentStatusLabel: Record<PortalDocument["status"], string> = {
	uploaded: "Uploaded",
	needs_review: "Needs review",
	approved: "Approved",
};

const documentStatusVariant: Record<PortalDocument["status"], "default" | "secondary" | "outline"> =
	{
		uploaded: "secondary",
		needs_review: "outline",
		approved: "default",
	};

export function PortalDocumentList({ documents }: PortalDocumentListProps) {
	return (
		<div className="grid gap-4">
			{documents.length === 0 ? (
				<Card className="border-dashed shadow-none">
					<CardContent className="py-12 text-center">
						<p className="font-medium">No documents uploaded yet</p>
						<p className="mt-1 text-sm text-muted-foreground">
							Uploaded files, bureau responses, and supporting evidence will appear here.
						</p>
					</CardContent>
				</Card>
			) : (
				documents.map((document) => (
					<Card key={document.id} className="shadow-none">
						<CardContent className="p-4">
							<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
								<div className="space-y-1">
									<div className="flex flex-wrap items-center gap-2">
										<p className="font-medium">{document.title}</p>
										<Badge variant={documentStatusVariant[document.status]}>
											{documentStatusLabel[document.status]}
										</Badge>
									</div>
									<p className="text-sm text-muted-foreground">
										{document.type} · {document.sizeLabel}
									</p>
									<p className="text-xs text-muted-foreground">
										Uploaded {formatPortalDate(document.uploadedAt)}
									</p>
								</div>
								<p className="text-sm text-muted-foreground sm:text-right">
									{document.source === "agency" ? "From your agency" : "Uploaded by you"}
								</p>
							</div>
						</CardContent>
					</Card>
				))
			)}
		</div>
	);
}
