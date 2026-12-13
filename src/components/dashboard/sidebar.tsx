"use client";

import { LayoutDashboard, Menu, Settings, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { useAgency } from "@/hooks/use-agency";
import { cn } from "@/lib/utils";

const navItems = [
	{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
	{ href: "/clients", label: "Clients", icon: Users },
	{ href: "/settings", label: "Settings", icon: Settings },
];

function NavLinks({ onClick }: { onClick?: () => void }) {
	const pathname = usePathname();
	return (
		<nav className="flex flex-col gap-1">
			{navItems.map((item) => {
				const Icon = item.icon;
				const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
				return (
					<Link
						key={item.href}
						href={item.href}
						onClick={onClick}
						className={cn(
							"flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
							isActive
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-muted hover:text-foreground",
						)}
					>
						<Icon className="h-4 w-4" aria-hidden="true" />
						{item.label}
					</Link>
				);
			})}
		</nav>
	);
}

function AgencyName({
	name,
	isLoading,
	className,
}: {
	name: string | undefined;
	isLoading: boolean;
	className?: string;
}) {
	if (isLoading && !name) {
		return (
			<>
				<span className="block h-5 w-32 animate-pulse rounded bg-muted" aria-hidden="true" />
				<span className="sr-only">Loading agency</span>
			</>
		);
	}
	return <span className={className}>{name ?? "ScoreOS"}</span>;
}

export function Sidebar() {
	const { agency, isLoading } = useAgency();
	const [open, setOpen] = useState(false);
	const agencyName = agency?.name;

	return (
		<>
			{/* Desktop sidebar */}
			<aside className="hidden lg:flex flex-col w-64 border-r min-h-screen p-4 gap-6">
				<div className="flex flex-col gap-1">
					<span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						ScoreOS
					</span>
					<AgencyName name={agencyName} isLoading={isLoading} className="font-semibold truncate" />
				</div>
				<NavLinks />
				<div className="mt-auto">
					<SignOutButton />
				</div>
			</aside>

			{/* Mobile header with sheet */}
			<div className="lg:hidden flex items-center justify-between border-b px-4 py-3 fixed top-0 left-0 right-0 bg-background z-50">
				<AgencyName name={agencyName} isLoading={isLoading} className="font-semibold" />
				<Sheet open={open} onOpenChange={setOpen}>
					<SheetTrigger asChild>
						<Button variant="ghost" size="icon" aria-label="Open navigation menu">
							<Menu className="h-5 w-5" aria-hidden="true" />
						</Button>
					</SheetTrigger>
					<SheetContent side="left" className="w-64 p-4">
						<SheetTitle className="sr-only">Navigation menu</SheetTitle>
						<SheetDescription className="sr-only">Dashboard navigation links</SheetDescription>
						<div className="mb-6">
							<AgencyName name={agencyName} isLoading={isLoading} className="font-semibold" />
						</div>
						<NavLinks onClick={() => setOpen(false)} />
						<div className="mt-auto">
							<SignOutButton onSignedOut={() => setOpen(false)} />
						</div>
					</SheetContent>
				</Sheet>
			</div>
		</>
	);
}
