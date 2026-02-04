import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { accounts, posts } from "@/app/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Users, Send, CheckCircle2, Heart, MessageSquare, ExternalLink, Loader2, Shield, AlertCircle } from "lucide-react";
import { getUserPosts, getPostEngagement } from "@/lib/linkedin";
import { decrypt } from "@/lib/encryption";
import { Badge } from "@/components/ui/badge";
import { Suspense } from "react";
import { LinkedInConnectButton } from "../settings/connect-button";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Analytics",
    description: "Track LinkedIn engagement and post performance.",
    robots: { index: false, follow: false },
};

async function AnalyticsContent() {
    const headersList = await headers();
    const session = await auth.api.getSession({
        headers: headersList
    });

    const user = session?.user;

    if (!user) {
        redirect("/");
    }

    const account = await db.query.accounts.findFirst({
        where: and(
            eq(accounts.userId, user.id),
            eq(accounts.providerId, "linkedin")
        )
    });

    if (!account || !account.accessToken || !account.accountId) {
        return (
            <Card className="bg-zinc-900/50 border-zinc-800 p-12 text-center">
                <div className="bg-blue-600/10 p-3 rounded-full w-fit mx-auto mb-4">
                    <Linkedin className="w-6 h-6 text-blue-500" />
                </div>
                <h3 className="text-lg font-medium text-zinc-300">LinkedIn Not Connected</h3>
                <p className="text-zinc-500 max-w-sm mx-auto mt-2">
                    Connect your LinkedIn account in Settings to view your post analytics.
                </p>
            </Card>
        );
    }

    let linkedInPosts = [];
    let totalLikes = 0;
    let totalComments = 0;
    let isLive = false;
    let isRevoked = false;

    try {
        const accessToken = decrypt(account.accessToken);
        const postsData = await getUserPosts(accessToken, account.accountId);
        
        const limitedPosts = postsData.elements.slice(0, 10);
        
        linkedInPosts = await Promise.all(limitedPosts.map(async (p: any) => {
            const engagement = await getPostEngagement(accessToken, encodeURIComponent(p.id));
            totalLikes += engagement.totalLikes;
            totalComments += engagement.totalComments;
            return {
                id: p.id,
                content: p.commentary,
                createdAt: p.createdAt,
                ...engagement
            };
        }));
        isLive = true;
    } catch (e: any) {
        console.warn("Live analytics fetch failed, falling back to local database:", e);
        
        if (e.message && (e.message.includes("401") || e.message.includes("REVOKED") || e.message.includes("revoked"))) {
             isRevoked = true;
        }

        // Fallback: Fetch posts from our local DB
        const localPosts = await db.query.posts.findMany({
            where: eq(posts.userId, user.id),
            orderBy: [desc(posts.createdAt)],
            limit: 10
        });
        
        linkedInPosts = localPosts.map(p => ({
            id: p.id,
            content: p.content,
            createdAt: p.createdAt.toISOString(),
            totalLikes: 0,
            totalComments: 0,
            isLocal: true
        }));
    }

    const stats = [
        { name: "Recent Posts", value: linkedInPosts.length, icon: Send, color: "text-blue-500" },
        { name: "Total Likes", value: totalLikes, icon: Heart, color: "text-red-500" },
        { name: "Total Comments", value: totalComments, icon: MessageSquare, color: "text-green-500" },
        { name: "Avg. Engagement", value: linkedInPosts.length ? ((totalLikes + totalComments) / linkedInPosts.length).toFixed(1) : 0, icon: Users, color: "text-purple-500" },
    ];

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {!isLive && (
                <div className={`border p-4 rounded-lg flex items-center gap-3 ${isRevoked ? "bg-red-500/10 border-red-500/20" : "bg-amber-500/10 border-amber-500/20"}`}>
                    {isRevoked ? <AlertCircle className="w-5 h-5 text-red-500" /> : <Shield className="w-5 h-5 text-amber-500" />}
                    <div className="text-sm flex-1">
                        <p className={`${isRevoked ? "text-red-500" : "text-amber-500"} font-medium`}>
                            {isRevoked ? "LinkedIn Connection Expired" : "Limited Permissions Mode"}
                        </p>
                        <p className="text-zinc-400">
                            {isRevoked 
                                ? "Your LinkedIn access token has been revoked or expired. Please reconnect to view live data." 
                                : "Live LinkedIn engagement data is restricted. Showing history from local database."}
                        </p>
                    </div>
                    {isRevoked && (
                        <div className="ml-auto">
                           <LinkedInConnectButton text="Reconnect" />
                        </div>
                    )}
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat) => (
                    <Card key={stat.name} className="bg-zinc-900/50 border-zinc-800">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-sm font-medium text-zinc-400">{stat.name}</CardTitle>
                            <stat.icon className={`w-4 h-4 ${stat.color}`} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stat.value}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="space-y-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-zinc-500" />
                    Recent Post Performance
                </h2>
                
                {linkedInPosts.length === 0 ? (
                    <Card className="bg-zinc-900/50 border-zinc-800 p-12 text-center text-zinc-500">
                        No recent posts found on LinkedIn.
                    </Card>
                ) : (
                    <div className="grid gap-4">
                        {linkedInPosts.map((post) => (
                            <Card key={post.id} className="bg-zinc-900/50 border-zinc-800 hover:bg-zinc-900/80 transition-colors group">
                                <CardContent className="p-6">
                                    <div className="flex justify-between gap-6">
                                        <div className="space-y-3 flex-1">
                                            <p className="text-sm text-zinc-300 line-clamp-2 leading-relaxed">
                                                {post.content}
                                            </p>
                                            <div className="flex items-center gap-4 text-xs text-zinc-500">
                                                <span className="flex items-center gap-1">
                                                    <Heart className="w-3 h-3 text-zinc-600" /> {post.totalLikes}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <MessageSquare className="w-3 h-3 text-zinc-600" /> {post.totalComments}
                                                </span>
                                                <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                                            </div>
                                        </div>
                                        <a 
                                            href={`https://www.linkedin.com/feed/update/${post.id}`} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="text-zinc-600 hover:text-white transition-colors p-2"
                                        >
                                            <ExternalLink className="w-4 h-4" />
                                        </a>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function AnalyticsSkeleton() {
    return (
        <div className="space-y-8 animate-pulse">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-24 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
                ))}
            </div>
            <div className="space-y-4">
                <div className="h-8 w-48 bg-zinc-900/50 rounded-lg" />
                {[1, 2, 3].map((i) => (
                    <div key={i} className="h-32 bg-zinc-900/50 border border-zinc-800 rounded-xl" />
                ))}
            </div>
        </div>
    );
}

export default function AnalyticsPage() {
    return (
        <div className="p-6 md:p-12">
            <div className="max-w-5xl mx-auto space-y-8">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold">Analytics</h1>
                        <p className="text-zinc-400">Real-time performance from your LinkedIn profile.</p>
                    </div>
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-500 border-blue-500/20">
                        LIVE DATA
                    </Badge>
                </div>

                <Suspense fallback={<AnalyticsSkeleton />}>
                    <AnalyticsContent />
                </Suspense>
            </div>
        </div>
    );
}

function Linkedin(props: any) {
    return (
      <svg
        {...props}
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    )
}
