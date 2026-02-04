import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { posts } from "@/app/db/schema";
import { eq, and, asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Timer, ArrowRight } from "lucide-react";
import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Scheduled Queue",
    description: "See your upcoming scheduled LinkedIn posts.",
    robots: { index: false, follow: false },
};

async function QueueContent() {
    const headersList = await headers();
    const session = await auth.api.getSession({
        headers: headersList
    });

    const user = session?.user;

    if (!user) {
        redirect("/");
    }

    const scheduledPosts = await db.query.posts.findMany({
        where: and(
            eq(posts.userId, user.id),
            eq(posts.status, "scheduled")
        ),
        orderBy: [asc(posts.scheduledFor)]
    });

    if (scheduledPosts.length === 0) {
        return (
            <Card className="bg-zinc-900/50 border-zinc-800 p-12 text-center">
                <p className="text-zinc-500">Queue is empty. Schedule some posts from the dashboard!</p>
            </Card>
        );
    }

    return (
        <div className="space-y-4 animate-in fade-in duration-500">
            {scheduledPosts.map((post) => (
                <Card key={post.id} className="bg-zinc-900/50 border-zinc-800">
                    <CardContent className="p-6 flex items-center gap-6">
                        <div className="flex-1 min-w-0">
                            <p className="text-sm text-zinc-300 line-clamp-2 mb-2">{post.content}</p>
                            <div className="flex items-center gap-2 text-xs text-zinc-500">
                                <Timer className="w-3 h-3" />
                                <span>Scheduled for: {new Date(post.scheduledFor).toLocaleString()}</span>
                            </div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-zinc-700 shrink-0" />
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

function QueueSkeleton() {
    return (
        <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
            ))}
        </div>
    );
}

export default async function QueuePage() {
    return (
        <div className="p-6 md:p-12">
            <div className="max-w-5xl mx-auto space-y-8">
                <div className="flex justify-between items-end">
                    <div>
                        <h1 className="text-3xl font-bold">Scheduled Queue</h1>
                        <p className="text-zinc-400">Your upcoming posts waiting to be published.</p>
                    </div>
                </div>

                <Suspense fallback={<QueueSkeleton />}>
                    <QueueContent />
                </Suspense>
            </div>
        </div>
    );
}
