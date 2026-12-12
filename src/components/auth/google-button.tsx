"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

const GOOGLE_ERROR_MESSAGE = "Google sign-in is unavailable, try email";

export function GoogleButton() {
	const [loading, setLoading] = useState(false);

	const handleGoogleSignIn = async () => {
		setLoading(true);
		try {
			const result = await authClient.signIn.social({
				provider: "google",
				callbackURL: "/dashboard",
			});
			if (result?.error) {
				console.error("Google sign-in failed", result.error);
				toast.error(GOOGLE_ERROR_MESSAGE);
				setLoading(false);
			}
		} catch (error) {
			console.error("Google sign-in failed", error);
			toast.error(GOOGLE_ERROR_MESSAGE);
			setLoading(false);
		}
	};

	return (
		<Button
			type="button"
			variant="outline"
			className="w-full"
			onClick={handleGoogleSignIn}
			disabled={loading}
		>
			{loading ? "Redirecting..." : "Continue with Google"}
		</Button>
	);
}
