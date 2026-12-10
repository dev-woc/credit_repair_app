import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import {
	agencies,
	clientDocuments,
	clientPortalUsers,
	clients,
	clientTasks,
	portalInvites,
} from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { portalInviteCreateSchema } from "@/lib/validations";

const INVITE_TTL_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function hashToken(token: string) {
	return createHash("sha256").update(token).digest("hex");
}

function createPortalToken() {
	return randomBytes(32).toString("base64url");
}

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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const [clientPortalUser, portalInviteRows, taskRows, documentRows] = await Promise.all([
		db.query.clientPortalUsers.findFirst({
			where: eq(clientPortalUsers.clientId, client.id),
		}),
		db.query.portalInvites.findMany({
			where: eq(portalInvites.clientId, client.id),
			orderBy: [desc(portalInvites.createdAt)],
		}),
		db.query.clientTasks.findMany({
			where: eq(clientTasks.clientId, client.id),
			orderBy: [desc(clientTasks.createdAt)],
		}),
		db.query.clientDocuments.findMany({
			where: eq(clientDocuments.clientId, client.id),
			orderBy: [desc(clientDocuments.uploadedAt)],
		}),
	]);

	return NextResponse.json({
		client,
		clientPortalUser,
		portalInvites: portalInviteRows,
		clientTasks: taskRows,
		clientDocuments: documentRows,
	});
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const user = await getUser();
	if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

	const agency = await getAgency(user.id);
	if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

	const { id } = await params;
	const client = await getClient(agency.id, id);
	if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

	const body = await request.json();
	const result = portalInviteCreateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
	}

	const portalToken = createPortalToken();
	const tokenHash = hashToken(portalToken);
	const expiresAt = new Date(
		Date.now() + (result.data.expiresInDays ?? INVITE_TTL_DAYS) * MS_PER_DAY,
	);

	const txResult = await db.transaction(async (tx) => {
		const existingPortalUser = await tx.query.clientPortalUsers.findFirst({
			where: eq(clientPortalUsers.clientId, client.id),
		});

		const [portalUser] = existingPortalUser
			? await tx
					.update(clientPortalUsers)
					.set({
						email: result.data.email,
						displayName: result.data.displayName ?? existingPortalUser.displayName,
						status: "pending",
						updatedAt: new Date(),
					})
					.where(eq(clientPortalUsers.id, existingPortalUser.id))
					.returning()
			: await tx
					.insert(clientPortalUsers)
					.values({
						agencyId: agency.id,
						clientId: client.id,
						email: result.data.email,
						displayName: result.data.displayName ?? "",
						status: "pending",
					})
					.returning();

		const [invite] = await tx
			.insert(portalInvites)
			.values({
				agencyId: agency.id,
				clientId: client.id,
				clientPortalUserId: portalUser.id,
				email: result.data.email,
				tokenHash,
				status: "pending",
				expiresAt,
				sentAt: new Date(),
			})
			.returning();

		return { portalUser, invite };
	});

	return NextResponse.json({
		clientPortalUser: txResult.portalUser,
		portalInvite: (({ tokenHash: _tokenHash, ...invite }) => invite)(txResult.invite),
		portalToken,
		expiresAt,
	});
}
