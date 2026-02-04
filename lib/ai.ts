import { groq } from "@ai-sdk/groq";
import { generateObject, streamObject } from "ai";
import { z } from "zod";

export interface GeneratePostOptions {
    topic: string;
    tone: "professional" | "casual" | "storytelling";
    keywords?: string[];
    instructions?: string; // Additional context from presets
}

export async function generateLinkedInPosts(options: GeneratePostOptions) {
    try {
        const result = await generateObject({
            model: groq("openai/gpt-oss-120b"),
            schema: z.object({
                posts: z.array(z.string().describe("The full text of a LinkedIn post variant")).length(3),
                metadata: z.object({
                    hashtags: z.array(z.string()),
                    readingTimeMinutes: z.number(),
                }).optional(),
            }),
            prompt: `Generate 3 high-impact LinkedIn post variants about "${options.topic}". 
Tone: ${options.tone}
${options.keywords ? `Keywords to include: ${options.keywords.join(", ")}` : ""}
${options.instructions ? `Special Instructions: ${options.instructions}` : ""}

Constraints:
- Each variant should be distinct.
- Include relevant hashtags.
- Max 300 characters per post.
- Focus on professional engagement and value.`,
        });

        return result.object.posts;
    } catch (error) {
        console.error("AI Generation Error:", error);
        throw new Error("Failed to generate posts with AI SDK. Please try again.");
    }
}
