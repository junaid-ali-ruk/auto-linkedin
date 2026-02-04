"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
    LayoutDashboard, 
    Library, 
    Timer, 
    BarChart3, 
    Settings2, 
    Settings,
    Sparkles
} from "lucide-react";

const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Posts", href: "/posts", icon: Library },
    { name: "Queue", href: "/queue", icon: Timer },
    { name: "Analytics", href: "/analytics", icon: BarChart3 },
    { name: "Presets", href: "/presets", icon: Settings2 },
    { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
    const pathname = usePathname();

    return (
        <div className="flex flex-col w-64 border-r border-zinc-800 bg-zinc-950 h-screen sticky top-0">
            <div className="p-6">
                <Link href="/" className="flex items-center gap-2">
                    <div className="bg-blue-600 p-2 rounded-lg">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xl font-bold text-white tracking-tight">PostAI</span>
                </Link>
            </div>
            <nav className="flex-1 px-4 space-y-1">
                {navigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                                isActive 
                                    ? "bg-blue-600/10 text-blue-500" 
                                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                            )}
                        >
                            <item.icon className={cn("w-4 h-4", isActive ? "text-blue-500" : "text-zinc-400")} />
                            {item.name}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
