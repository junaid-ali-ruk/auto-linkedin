import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { presets } from "@/app/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Settings2, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Brand Presets",
    description: "Manage your brand tones, voices, and AI presets.",
    robots: { index: false, follow: false },
};

async function PresetsContent() {
    const headersList = await headers();
    const session = await auth.api.getSession({
        headers: headersList
    });

    const user = session?.user;

    if (!user) {
        redirect("/");
    }

    const userPresets = await db.query.presets.findMany({
        where: eq(presets.userId, user.id),
        orderBy: [desc(presets.createdAt)]
    });

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-500">
            {/* Default AI Preset */}
            <Card className="bg-blue-600/5 border-blue-500/20">
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">SYSTEM DEFAULT</Badge>
                        <Sparkles className="w-5 h-5 text-blue-500" />
                    </div>
                    <CardTitle className="mt-4">Standard Professional</CardTitle>
                    <CardDescription className="text-zinc-400">Balanced, engaging, and professional tone suitable for most business updates.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="border-zinc-800">Insightful</Badge>
                        <Badge variant="outline" className="border-zinc-800">Clear</Badge>
                        <Badge variant="outline" className="border-zinc-800">Direct</Badge>
                    </div>
                </CardContent>
            </Card>

            {userPresets.map((preset) => (
                <Card key={preset.id} className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <Badge variant="outline" className="border-zinc-800">CUSTOM</Badge>
                            <Settings2 className="w-5 h-5 text-zinc-600" />
                        </div>
                        <CardTitle className="mt-4">{preset.name}</CardTitle>
                        <CardDescription className="text-zinc-400">{preset.description || "No description provided."}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="border-zinc-800">{preset.tone.toUpperCase()}</Badge>
                            {preset.keywords?.map(k => (
                                <Badge key={k} variant="outline" className="border-zinc-800">{k}</Badge>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

function PresetsSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
            {[1, 2].map((i) => (
                <div key={i} className="h-48 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
            ))}
        </div>
    );
}

export default function PresetsPage() {
    return (
        <div className="p-6 md:p-12">
            <div className="max-w-5xl mx-auto space-y-8">
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold">Brand Presets</h1>
                        <p className="text-zinc-400">Manage your brand voices, tones, and AI personas.</p>
                    </div>
                    <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
                        <Plus className="w-4 h-4" />
                        Create Preset
                    </Button>
                </div>

                <Suspense fallback={<PresetsSkeleton />}>
                    <PresetsContent />
                </Suspense>
            </div>
        </div>
    );
}
