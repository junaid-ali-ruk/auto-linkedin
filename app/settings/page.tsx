import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { accounts } from "@/app/db/schema";
import { eq, and } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Linkedin, Shield, Bell } from "lucide-react";
import { LinkedInConnectButton } from "./connect-button";
import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Settings",
    description: "Manage your profile, LinkedIn connection, and preferences.",
    robots: { index: false, follow: false },
};

async function SettingsContent() {
    const headersList = await headers();
    const session = await auth.api.getSession({
        headers: headersList
    });

    const user = session?.user;

    if (!user) {
        redirect("/");
    }

    const linkedinAccount = await db.query.accounts.findFirst({
        where: and(
            eq(accounts.userId, user.id),
            eq(accounts.providerId, "linkedin")
        )
    });

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-500">
            <div className="lg:col-span-2 space-y-8">
                {/* Profile Section */}
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <div className="bg-zinc-800 p-3 rounded-full">
                            <User className="w-6 h-6 text-zinc-400" />
                        </div>
                        <div>
                            <CardTitle>Personal Profile</CardTitle>
                            <CardDescription>Your personal information and identity.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <p className="text-xs font-medium text-zinc-500 uppercase">Name</p>
                                <p className="text-sm">{user.name || "Unknown"}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-xs font-medium text-zinc-500 uppercase">Email</p>
                                <p className="text-sm">{user.email || "Unknown"}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* LinkedIn Connection */}
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="flex flex-row items-center gap-4">
                        <div className="bg-blue-600/10 p-3 rounded-full">
                            <Linkedin className="w-6 h-6 text-blue-500" />
                        </div>
                        <div>
                            <CardTitle>LinkedIn Integration</CardTitle>
                            <CardDescription>Control your LinkedIn connection and permissions.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between p-4 bg-zinc-950 rounded-lg border border-zinc-800">
                            <div className="flex items-center gap-3">
                                <Linkedin className="w-5 h-5 text-zinc-400" />
                                                                        <div>
                                                                            <p className="text-sm font-medium">LinkedIn Account</p>
                                                                            <p className="text-xs text-zinc-500">{linkedinAccount ? "Connected" : "Not connected"}</p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex gap-2">
                                                                        {linkedinAccount && (
                                                                            <Badge className="bg-green-500/10 text-green-500 border-green-500/20 mr-2">ACTIVE</Badge>
                                                                        )}
                                                                        <LinkedInConnectButton text={linkedinAccount ? "Reconnect" : "Connect"} />
                                                                    </div>
                                                                </div>                    </CardContent>
                    <CardFooter className="bg-zinc-900/30 border-t border-zinc-800 p-4">
                        <p className="text-xs text-zinc-500">Last synced: {linkedinAccount ? new Date(linkedinAccount.updatedAt).toLocaleString() : "Never"}</p>
                    </CardFooter>
                </Card>
            </div>

            <div className="space-y-8">
                {/* Security */}
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="flex flex-row items-center gap-3 pb-2">
                        <Shield className="w-4 h-4 text-zinc-500" />
                        <CardTitle className="text-base">Security</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-zinc-500 mb-4">Your tokens are encrypted using AES-256-GCM.</p>
                        <Button variant="outline" size="sm" className="w-full border-zinc-800 text-zinc-400">Manage Keys</Button>
                    </CardContent>
                </Card>

                {/* Notifications */}
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="flex flex-row items-center gap-3 pb-2">
                        <Bell className="w-4 h-4 text-zinc-500" />
                        <CardTitle className="text-base">Notifications</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-zinc-500 mb-4">Email alerts for failed posts and account sync issues.</p>
                        <Button variant="outline" size="sm" className="w-full border-zinc-800 text-zinc-400">Configure</Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function SettingsSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-pulse">
            <div className="lg:col-span-2 space-y-8">
                <div className="h-48 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
                <div className="h-48 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
            </div>
            <div className="space-y-8">
                <div className="h-32 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
                <div className="h-32 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
            </div>
        </div>
    );
}

export default function SettingsPage() {
    return (
        <div className="p-6 md:p-12">
            <div className="max-w-5xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold">Settings</h1>
                    <p className="text-zinc-400">Manage your profile, connections, and preferences.</p>
                </div>

                <Suspense fallback={<SettingsSkeleton />}>
                    <SettingsContent />
                </Suspense>
            </div>
        </div>
    );
}
