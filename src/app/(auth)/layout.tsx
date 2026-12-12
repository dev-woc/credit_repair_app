import { Gauge } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
	return (
		<div className="flex min-h-screen items-center justify-center bg-background p-4">
			<div className="w-full max-w-md">
				<div className="mb-6 flex justify-center">
					<Link href="/" aria-label="ScoreOS home" className="flex items-center gap-2">
						<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
							<Gauge className="h-5 w-5" aria-hidden="true" />
						</span>
						<span className="text-xl font-semibold tracking-tight">ScoreOS</span>
					</Link>
				</div>
				{children}
			</div>
		</div>
	);
}
