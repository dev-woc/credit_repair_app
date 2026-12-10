import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clientTasks, portalInvites } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { portalTaskUpdateSchema } from "@/lib/validations";

function hashToken(token: string) {
	return createHash("sha256").update(token).digest("hex");
}

async function getInviteByToken(token: string) {
	return db.query.portalInvites.findFirst({
		where: eq(portalInvites.tokenHash, hashToken(token)),
	});
}

export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ token: string; taskId: string }> },
) {
	const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
	const { success } = apiRateLimiter.check(ip);
	if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

	const { token, taskId } = await params;
	const invite = await getInviteByToken(token);
	if (!invite) return NextResponse.json({ error: "Invalid portal link" }, { status: 404 });
	if (invite.status === "revoked") {
		return NextResponse.json({ error: "Portal link revoked" }, { status: 403 });
	}
	if (invite.expiresAt.getTime() < Date.now()) {
		return NextResponse.json({ error: "Portal link expired" }, { status: 410 });
	}

	const task = await db.query.clientTasks.findFirst({
		where: and(eq(clientTasks.id, taskId), eq(clientTasks.clientId, invite.clientId)),
	});
	if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

	const body = await request.json();
	const result = portalTaskUpdateSchema.safeParse(body);
	if (!result.success) {
		return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
	}

	const updates: Record<string, unknown> = {
		status: result.data.status,
		updatedAt: new Date(),
	};

	if (result.data.status === "submitted" && !task.submittedAt) {
		updates.submittedAt = new Date();
	}
	if (result.data.status === "completed" && !task.completedAt) {
		updates.completedAt = new Date();
	}

	const [updated] = await db
		.update(clientTasks)
		.set(updates)
		.where(and(eq(clientTasks.id, task.id), eq(clientTasks.clientId, invite.clientId)))
		.returning();

	return NextResponse.json({ task: updated });
}
