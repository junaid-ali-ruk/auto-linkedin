import { serve } from "@upstash/workflow/nextjs";
import { db } from "@/lib/db";
import { posts, accounts } from "@/app/db/schema";
import { eq, and, lte } from "drizzle-orm";
import { decrypt } from "@/lib/encryption";
import { publishToLinkedIn } from "@/lib/linkedin";

export const { POST } = serve(async (context) => {
	const now = new Date();

	// 1. Fetch posts that are scheduled and ready to be published
	const postsToPublish = await context.run("fetch-ready-posts", async () => {
		return await db.query.posts.findMany({
			where: and(
				eq(posts.status, "scheduled"),
				lte(posts.scheduledFor, now)
			),
		});
	});

	if (postsToPublish.length === 0) {
		return { message: "No posts to process" };
	}

	const results = {
		processed: 0,
		failed: 0,
	};

	// 2. Process each post sequentially with retries handled by Upstash Workflow
	for (const post of postsToPublish) {
		try {
			await context.run(`publish-post-${post.id}`, async () => {
				const account = await db.query.accounts.findFirst({
					where: and(
						eq(accounts.userId, post.userId),
						eq(accounts.providerId, "linkedin")
					),
				});

				if (!account || !account.accessToken || !account.accountId) {
					throw new Error("No LinkedIn account or token found for user");
				}

				const accessToken = decrypt(account.accessToken);
				
				// Publish to LinkedIn
				await publishToLinkedIn(accessToken, account.accountId, post.content);

				// Update post status in DB
				await db.update(posts)
					.set({ 
						status: "published", 
						publishedAt: new Date(), 
						updatedAt: new Date() 
					})
					.where(eq(posts.id, post.id));
			});
			results.processed++;
		} catch (error: any) {
			console.error(`Workflow failure for post ${post.id}:`, error.message);
			await db.update(posts)
				.set({ 
					status: "failed", 
					errorMessage: error.message, 
					updatedAt: new Date() 
				})
				.where(eq(posts.id, post.id));
			results.failed++;
			// We don't throw here to allow other posts in the loop to be processed
		}
	}

	return results;
});
