import { Elysia, t } from "elysia";
import { auth } from "@/lib/auth";
import { cors } from "@elysiajs/cors";
import { generateLinkedInPosts } from "@/lib/ai";
import { db } from "@/lib/db";
import { posts, accounts } from "@/app/db/schema";
import { eq, and, lte } from "drizzle-orm";
import { decrypt } from "@/lib/encryption";
import { publishToLinkedIn } from "@/lib/linkedin";

const CRON_SECRET = process.env.CRON_SECRET;
const DEFAULT_ORIGIN =
    process.env.NEXT_PUBLIC_APP_URL
    || process.env.NEXT_PUBLIC_API_URL
    || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

const allowedOrigins = new Set(
    [process.env.NEXT_PUBLIC_APP_URL, process.env.NEXT_PUBLIC_API_URL, DEFAULT_ORIGIN]
        .filter(Boolean)
        .map((origin) => {
            try {
                return new URL(origin as string).origin;
            } catch {
                return origin as string;
            }
        })
);

const rateLimits = new Map<string, { count: number; resetAt: number }>();

const isOriginAllowed = (request: Request) => {
    const origin = request.headers.get("origin");
    if (!origin) return true;

    try {
        if (origin === new URL(request.url).origin) {
            return true;
        }
    } catch {
        // ignore invalid request.url
    }

    return allowedOrigins.has(origin);
};

const enforceSameOrigin = (request: Request, set: { status?: number | string }) => {
    if (!isOriginAllowed(request)) {
        set.status = 403;
        return { error: "Forbidden" };
    }

    return null;
};

const getClientKey = (request: Request, session?: { user?: { id?: string } }) => {
    if (session?.user?.id) {
        return `user:${session.user.id}`;
    }

    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim()
        || request.headers.get("x-real-ip")
        || "unknown";

    return `ip:${ip}`;
};

const isRateLimited = (key: string, windowMs: number, max: number) => {
    const now = Date.now();
    const entry = rateLimits.get(key);

    if (!entry || entry.resetAt <= now) {
        rateLimits.set(key, { count: 1, resetAt: now + windowMs });
        return false;
    }

    if (entry.count >= max) {
        return true;
    }

    entry.count += 1;
    return false;
};

const app = new Elysia({ prefix: "/api" })
    .use(cors({
        origin: (request) => {
            const origin = request.headers.get("origin");
            if (!origin) return false;
            return isOriginAllowed(request);
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        maxAge: 600,
    }))
    .derive(async ({ request }) => {
        const session = await auth.api.getSession({ headers: request.headers });
        return { session };
    })
    .all("/auth/*", async ({ request }) => {
        return auth.handler(request);
    })
    .group("/posts", (app) =>
        app
            .post("/generate", async ({ body, session, set, request }) => {
                if (!session) {
                    set.status = 401;
                    return { error: "Unauthorized" };
                }

                const originError = enforceSameOrigin(request, set);
                if (originError) return originError;

                const clientKey = getClientKey(request, session);
                if (isRateLimited(clientKey, 60_000, 10)) {
                    set.status = 429;
                    return { error: "Too many requests. Please slow down." };
                }

                const topic = body.topic?.trim();
                if (!topic) {
                    set.status = 400;
                    return { error: "Topic is required." };
                }

                try {
                    const variants = await generateLinkedInPosts({
                        ...body,
                        topic,
                    });
                    return { variants };
                } catch (e: any) {
                    console.error("AI generation failed:", e);
                    set.status = 500;
                    return { error: "Failed to generate posts. Please try again." };
                }
            }, {
                body: t.Object({
                    topic: t.String({ minLength: 3, maxLength: 500 }),
                    tone: t.Union([t.Literal("professional"), t.Literal("casual"), t.Literal("storytelling")]),
                    keywords: t.Optional(t.Array(t.String({ minLength: 1, maxLength: 40 })))
                })
            })
            .post("/schedule", async ({ body, session, set, request }) => {
                if (!session) {
                    set.status = 401;
                    return { error: "Unauthorized" };
                }

                const originError = enforceSameOrigin(request, set);
                if (originError) return originError;

                const clientKey = getClientKey(request, session);
                if (isRateLimited(clientKey, 60_000, 20)) {
                    set.status = 429;
                    return { error: "Too many requests. Please slow down." };
                }

                const { content, scheduledFor } = body;
                const trimmedContent = content?.trim();
                if (!trimmedContent) {
                    set.status = 400;
                    return { error: "Content is required." };
                }

                const scheduledDate = new Date(scheduledFor);
                if (Number.isNaN(scheduledDate.getTime())) {
                    set.status = 400;
                    return { error: "Invalid scheduled date." };
                }

                try {
                    const [newPost] = await db.insert(posts).values({
                        userId: session.user.id,
                        content: trimmedContent,
                        scheduledFor: scheduledDate,
                        status: "scheduled",
                    }).returning();

                    return { success: true, post: newPost };
                } catch (e: any) {
                    console.error("Schedule post failed:", e);
                    set.status = 500;
                    return { error: "Failed to schedule post. Please try again." };
                }
            }, {
                body: t.Object({
                    content: t.String({ minLength: 1, maxLength: 3000 }),
                    scheduledFor: t.String(),
                })
            })
            .post("/post-now", async ({ body, session, set, request }) => {
                if (!session) {
                    set.status = 401;
                    return { error: "Unauthorized" };
                }

                const originError = enforceSameOrigin(request, set);
                if (originError) return originError;

                const clientKey = getClientKey(request, session);
                if (isRateLimited(clientKey, 60_000, 10)) {
                    set.status = 429;
                    return { error: "Too many requests. Please slow down." };
                }

                const { content } = body;
                const trimmedContent = content?.trim();
                if (!trimmedContent) {
                    set.status = 400;
                    return { error: "Content is required." };
                }

                try {
                    const account = await db.query.accounts.findFirst({
                        where: and(
                            eq(accounts.userId, session.user.id),
                            eq(accounts.providerId, "linkedin")
                        )
                    });

                    if (!account || !account.accessToken || !account.accountId) {
                        set.status = 400;
                        return { error: "LinkedIn account not connected. Please reconnect your account." };
                    }

                    const accessToken = decrypt(account.accessToken);

                    await publishToLinkedIn(accessToken, account.accountId, trimmedContent);

                    const [newPost] = await db.insert(posts).values({
                        userId: session.user.id,
                        content: trimmedContent,
                        scheduledFor: new Date(),
                        publishedAt: new Date(),
                        status: "published",
                    }).returning();

                    return { success: true, post: newPost };
                } catch (e: any) {
                    console.error("Post now failed:", e);
                    set.status = 500;
                    return { error: "Failed to publish post. Please try again." };
                }
            }, {
                body: t.Object({
                    content: t.String({ minLength: 1, maxLength: 3000 }),
                })
            })
    )
    .group("/cron", (app) =>
        app
            .post("/process-posts", async ({ request, set }) => {
                const authHeader = request.headers.get("Authorization");
                if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
                    set.status = 401;
                    return { error: "Unauthorized" };
                }

                const now = new Date();
                const postsToPublish = await db.query.posts.findMany({
                    where: and(
                        eq(posts.status, "scheduled"),
                        lte(posts.scheduledFor, now)
                    )
                });

                let processedCount = 0;
                let failedCount = 0;

                for (const post of postsToPublish) {
                    try {
                        const account = await db.query.accounts.findFirst({
                            where: and(
                                eq(accounts.userId, post.userId),
                                eq(accounts.providerId, "linkedin")
                            )
                        });

                        if (!account || !account.accessToken || !account.accountId) {
                            throw new Error("No LinkedIn account or token found for user");
                        }

                        const accessToken = decrypt(account.accessToken);
                        await publishToLinkedIn(accessToken, account.accountId, post.content);

                        await db.update(posts)
                            .set({ status: "published", publishedAt: new Date(), updatedAt: new Date() })
                            .where(eq(posts.id, post.id));

                        processedCount++;
                    } catch (e: any) {
                        console.error(`Failed to process post ${post.id}:`, e);
                        await db.update(posts)
                            .set({ status: "failed", errorMessage: e?.message ?? "Unknown error", updatedAt: new Date() })
                            .where(eq(posts.id, post.id));
                        failedCount++;
                    }
                }

                return { processed: processedCount, failed: failedCount };
            })
    )
    .get("/health", () => ({ status: "ok" }));

export const GET = app.handle;
export const POST = app.handle;
export const PUT = app.handle;
export const DELETE = app.handle;
export const PATCH = app.handle;

export type App = typeof app;
