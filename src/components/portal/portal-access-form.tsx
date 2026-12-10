"use client";

import { ArrowRight, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PortalAccessForm() {
	const router = useRouter();
	const [accessCode, setAccessCode] = useState("demo-portal");
	const [loading, setLoading] = useState(false);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		router.push(`/portal/${encodeURIComponent(accessCode.trim().toLowerCase())}`);
	};

	return (
		<Card className="border-border/60 bg-background/80 shadow-lg backdrop-blur">
			<CardHeader>
				<div className="flex items-center gap-2 text-sm text-muted-foreground">
					<Shield className="h-4 w-4" />
					Secure client access
				</div>
				<CardTitle className="text-xl">Open your case portal</CardTitle>
				<CardDescription>
					Use your invite code to view tasks, documents, and progress updates in one place.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handleSubmit}>
					<div className="space-y-2">
						<Label htmlFor="accessCode">Access code</Label>
						<Input
							id="accessCode"
							value={accessCode}
							onChange={(e) => setAccessCode(e.target.value)}
							placeholder="demo-portal"
							autoComplete="one-time-code"
						/>
					</div>
					<div className="flex flex-col gap-3 sm:flex-row">
						<Button type="submit" className="w-full sm:w-auto" disabled={loading}>
							{loading ? "Opening portal..." : "Open portal"}
							<ArrowRight className="h-4 w-4" />
						</Button>
						<Button
							type="button"
							variant="outline"
							className="w-full sm:w-auto"
							onClick={() => router.push("/portal/demo-portal")}
						>
							Use demo portal
						</Button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}
