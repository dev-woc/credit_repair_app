import { createHash } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
	clientDocuments,
	clientPortalUsers,
	clients,
	clientTasks,
	portalInvites,
} from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";

function hashToken(token: string) {
	return createHash("sha256").update(token).digest("hex");
}

async function getInviteByToken(token: string) {
	return db.query.portalInvites.findFirst({
		where: eq(portalInvites.tokenHash, hashToken(token)),
	});
}

export async function GET(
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

	const [clientPortalUser, client, tasks, documents] = await Promise.all([
		invite.clientPortalUserId
			? db.query.clientPortalUsers.findFirst({
					where: eq(clientPortalUsers.id, invite.clientPortalUserId),
				})
			: Promise.resolve(null),
		db.query.clients.findFirst({ where: eq(clients.id, invite.clientId) }),
		db.query.clientTasks.findMany({
			where: eq(clientTasks.clientId, invite.clientId),
			orderBy: [desc(clientTasks.createdAt)],
		}),
		db.query.clientDocuments.findMany({
			where: eq(clientDocuments.clientId, invite.clientId),
			orderBy: [desc(clientDocuments.uploadedAt)],
		}),
	]);

	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	if (clientPortalUser) {
		await db
			.update(clientPortalUsers)
			.set({
				status: "active",
				lastSeenAt: new Date(),
				updatedAt: new Date(),
			})
			.where(eq(clientPortalUsers.id, clientPortalUser.id));
	}

	if (invite.status === "pending") {
		const acceptedAt = new Date();
		await db
			.update(portalInvites)
			.set({
				status: "accepted",
				acceptedAt,
				updatedAt: new Date(),
			})
			.where(eq(portalInvites.id, invite.id));

		return NextResponse.json({
			client,
			clientPortalUser,
			portalInvite: (({ tokenHash: _tokenHash, ...portalInvite }) => ({
				...portalInvite,
				status: "accepted",
				acceptedAt,
			}))(invite),
			clientTasks: tasks,
			clientDocuments: documents,
		});
	}

	return NextResponse.json({
		client,
		clientPortalUser,
		portalInvite: (({ tokenHash: _tokenHash, ...portalInvite }) => portalInvite)(invite),
		clientTasks: tasks,
		clientDocuments: documents,
	});
}
