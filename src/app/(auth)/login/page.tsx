import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "@/components/auth/google-button";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
	return (
		<Card>
			<CardHeader className="text-center">
				<h1 data-slot="card-title" className="text-2xl leading-none font-semibold">
					Welcome back
				</h1>
				<CardDescription>Sign in to your account</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<GoogleButton />
				<div className="flex items-center gap-4">
					<Separator className="flex-1" />
					<span className="text-sm text-muted-foreground">or</span>
					<Separator className="flex-1" />
				</div>
				<LoginForm />
				<p className="text-center text-sm text-muted-foreground">
					Don&apos;t have an account?{" "}
					<Link href="/signup" className="text-primary underline-offset-4 hover:underline">
						Sign up
					</Link>
				</p>
			</CardContent>
		</Card>
	);
}
