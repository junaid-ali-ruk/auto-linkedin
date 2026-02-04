import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { posts } from "@/app/db/schema";
import { eq, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Posts Library",
    description: "Review and manage your drafted, scheduled, and published posts.",
    robots: { index: false, follow: false },
};

async function PostsContent() {
    const headersList = await headers();
    const sessionPromise = auth.api.getSession({
        headers: headersList
    });

    const session = await sessionPromise;

    const user = session?.user;

    if (!user) {
        redirect("/");
    }

    const userPosts = await db.query.posts.findMany({
        where: eq(posts.userId, user.id),
        orderBy: [desc(posts.createdAt)]
    });

    const statusIcons = {
        draft: Clock,
        scheduled: Calendar,
        published: CheckCircle,
        failed: AlertCircle
    };

    const statusColors = {
        draft: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
        scheduled: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        published: "bg-green-500/10 text-green-400 border-green-500/20",
        failed: "bg-red-500/10 text-red-400 border-red-500/20"
    };

    if (userPosts.length === 0) {
        return (
            <Card className="bg-zinc-900/50 border-zinc-800 p-12 text-center">
                <p className="text-zinc-500">No posts found. Start generating on the dashboard!</p>
            </Card>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-500">
            {userPosts.map((post) => {
                const Icon = statusIcons[post.status];
                return (
                    <Card key={post.id} className="bg-zinc-900/50 border-zinc-800 flex flex-col">
                        <CardContent className="p-6 flex-1 space-y-4">
                            <div className="flex justify-between items-start">
                                <Badge variant="outline" className={statusColors[post.status]}>
                                    <Icon className="w-3 h-3 mr-1" />
                                    {post.status.toUpperCase()}
                                </Badge>
                                <span className="text-xs text-zinc-500">
                                    {new Date(post.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                            <p className="text-sm text-zinc-300 line-clamp-6 whitespace-pre-wrap">
                                {post.content}
                            </p>
                        </CardContent>
                        <CardFooter className="p-4 border-t border-zinc-800 bg-zinc-900/30 text-xs text-zinc-500">
                            {post.status === 'scheduled' ? (
                                <span>Scheduled for: {new Date(post.scheduledFor).toLocaleString()}</span>
                            ) : post.publishedAt ? (
                                <span>Published on: {new Date(post.publishedAt).toLocaleString()}</span>
                            ) : (
                                <span>Created: {new Date(post.createdAt).toLocaleString()}</span>
                            )}
                        </CardFooter>
                    </Card>
                );
            })}
        </div>
    );
}

function PostsSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-64 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
            ))}
        </div>
    );
}

export default function PostsPage() {
    return (
        <div className="p-6 md:p-12">
            <div className="max-w-5xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold">Posts Library</h1>
                    <p className="text-zinc-400">Manage your drafted, scheduled, and published content.</p>
                </div>

                <Suspense fallback={<PostsSkeleton />}>
                    <PostsContent />
                </Suspense>
            </div>
        </div>
    );
}
