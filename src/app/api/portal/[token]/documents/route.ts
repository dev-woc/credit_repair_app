import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clientDocuments, clientPortalUsers, clientTasks, portalInvites } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { portalDocumentCreateSchema } from "@/lib/validations";

function hashToken(token: string) {
	return createHash("sha256").update(token).digest("hex");
}

async function getInviteByToken(token: string) {
	return db.query.portalInvites.findFirst({
		where: eq(portalInvites.tokenHash, hashToken(token)),
	});
}

export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ token: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { token } = await params;
	const invite = await getInviteByToken(token);
	if (!invite) return NextResponse.json({ error: "Invalid portal link" }, { status: 404 });
	if (invite.status === "revoked") {
		return NextResponse.json({ error: "Portal link revoked" }, { status: 403 });
	}
	if (invite.expiresAt.getTime() < Date.now()) {
		return NextResponse.json({ error: "Portal link expired" }, { status: 410 });
	}

	const body = await request.json();
	const result = portalDocumentCreateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
	}

	if (result.data.clientTaskId) {
		const task = await db.query.clientTasks.findFirst({
			where: and(
				eq(clientTasks.id, result.data.clientTaskId),
				eq(clientTasks.clientId, invite.clientId),
			),
		});
		if (!task) {
			return NextResponse.json({ error: "Task not found" }, { status: 404 });
		}
	}

	const portalUser = invite.clientPortalUserId
		? await db.query.clientPortalUsers.findFirst({
				where: eq(clientPortalUsers.id, invite.clientPortalUserId),
			})
		: null;

	const [document] = await db
		.insert(clientDocuments)
		.values({
			agencyId: invite.agencyId,
			clientId: invite.clientId,
			clientTaskId: result.data.clientTaskId ?? null,
			clientPortalUserId: portalUser?.id ?? null,
			documentType: result.data.documentType ?? "other",
			fileName: result.data.fileName,
			fileUrl: result.data.fileUrl,
			mimeType: result.data.mimeType ?? "",
			submissionStatus: "submitted",
			reviewStatus: "pending",
			submittedAt: new Date(),
			uploadedAt: new Date(),
			notes: result.data.notes ?? "",
		})
		.returning();

	if (result.data.clientTaskId) {
		await db
			.update(clientTasks)
			.set({
				status: "submitted",
				submittedAt: new Date(),
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(clientTasks.id, result.data.clientTaskId),
					eq(clientTasks.clientId, invite.clientId),
				),
			);
	}

	return NextResponse.json({ document }, { status: 201 });
}
