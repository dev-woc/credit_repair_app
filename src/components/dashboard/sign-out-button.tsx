"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

export function SignOutButton({
	className,
	onSignedOut,
}: {
	className?: string;
	onSignedOut?: () => void;
}) {
	const router = useRouter();
	const [pending, setPending] = useState(false);
	const mountedRef = useRef(true);

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	async function handleSignOut() {
		setPending(true);
		try {
			await authClient.signOut();
		} catch (err) {
			console.error(err);
		} finally {
			// Always leave the dashboard, even if signOut failed, so the user is never stuck.
			onSignedOut?.();
			router.push("/login");
			router.refresh();
			if (mountedRef.current) setPending(false);
		}
	}

	return (
		<Button
			type="button"
			variant="ghost"
			size="sm"
			disabled={pending}
			aria-busy={pending}
			onClick={handleSignOut}
			className={cn("w-full justify-start gap-2 text-muted-foreground", className)}
		>
			<LogOut className="h-4 w-4" aria-hidden="true" />
			{pending ? "Signing out..." : "Sign Out"}
		</Button>
	);
}
