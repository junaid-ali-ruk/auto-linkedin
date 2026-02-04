import { treaty } from "@elysiajs/eden";
import type { App } from "@/app/api/[[...slug]]/route";

const url = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export const client = treaty<App>(url, {
    headers: {
        'Content-Type': 'application/json',
    }
});
