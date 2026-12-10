import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clientDocuments, clients, clientTasks } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { documentReviewUpdateSchema } from "@/lib/validations";

async function getUser() {
	const { data } = await getAuth().getSession();
	return data?.user ?? null;
}

async function getAgency(userId: string) {
	return db.query.agencies.findFirst({ where: eq(agencies.ownerId, userId) });
}

async function getClient(agencyId: string, clientId: string) {
	return db.query.clients.findFirst({
		where: and(eq(clients.id, clientId), eq(clients.agencyId, agencyId)),
	});
}

async function getDocument(agencyId: string, clientId: string, documentId: string) {
	return db.query.clientDocuments.findFirst({
		where: and(
			eq(clientDocuments.id, documentId),
			eq(clientDocuments.clientId, clientId),
			eq(clientDocuments.agencyId, agencyId),
		),
		with: { clientTask: true, clientPortalUser: true },
	});
}

export async function GET(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string; documentId: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id, documentId } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const document = await getDocument(agency.id, client.id, documentId);
	if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });

	return NextResponse.json({ document });
}

export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string; documentId: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id, documentId } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const document = await getDocument(agency.id, client.id, documentId);
	if (!document) return NextResponse.json({ error: "Document not found" }, { status: 404 });

	const body = await request.json();
	const result = documentReviewUpdateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
	}

	const [updated] = await db
		.update(clientDocuments)
		.set({
			reviewStatus: result.data.reviewStatus,
			reviewNotes: result.data.reviewNotes ?? "",
			reviewedByUserId: result.data.reviewedByUserId ?? user.id,
			reviewedAt: new Date(),
			updatedAt: new Date(),
		})
		.where(and(eq(clientDocuments.id, document.id), eq(clientDocuments.agencyId, agency.id)))
		.returning();

	if (updated.clientTaskId) {
		await db
			.update(clientTasks)
			.set({
				status:
					result.data.reviewStatus === "approved"
						? "approved"
						: result.data.reviewStatus === "rejected"
							? "rejected"
							: "in_review",
				reviewedAt: new Date(),
				reviewNotes: result.data.reviewNotes ?? "",
				updatedAt: new Date(),
			})
			.where(and(eq(clientTasks.id, updated.clientTaskId), eq(clientTasks.agencyId, agency.id)));
	}

	return NextResponse.json({ document: updated });
}
