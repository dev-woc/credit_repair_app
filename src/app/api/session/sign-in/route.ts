import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuth } from "@/lib/auth/server";

const signInSchema = z.object({
	email: z.string().trim().email("Please enter a valid email"),
	password: z.string().min(1, "Password is required"),
});

const GENERIC_SIGN_IN_ERROR = "Something went wrong signing in. Please try again.";

export async function POST(request: Request) {
	try {
		const body = await request.json().catch(() => null);
		const result = signInSchema.safeParse(body);

		if (!result.success) {
			return NextResponse.json(
				{ error: result.error.issues[0]?.message ?? "Invalid login data" },
				{ status: 400 },
			);
		}

		const { error } = await getAuth().signIn.email({
			email: result.data.email,
			password: result.data.password,
		});

		if (error) {
			console.error("Session login rejected by auth", error);
			const status = typeof error.status === "number" ? error.status : undefined;
			if (status && status >= 400 && status < 500) {
				return NextResponse.json({ error: "Invalid email or password" }, { status });
			}
			return NextResponse.json({ error: GENERIC_SIGN_IN_ERROR }, { status: 500 });
		}

		return NextResponse.json({ ok: true });
	} catch (error) {
		console.error("Session login failed", error);
		return NextResponse.json({ error: GENERIC_SIGN_IN_ERROR }, { status: 500 });
	}
}
