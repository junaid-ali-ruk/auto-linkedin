import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as schema from "../app/db/schema";
import { encrypt } from "./encryption";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
            user: schema.users,
            session: schema.sessions,
            account: schema.accounts,
            verification: schema.verifications,
        },
    }),
    socialProviders: {
        linkedin: {
            clientId: process.env.LINKEDIN_CLIENT_ID!,
            clientSecret: process.env.LINKEDIN_CLIENT_SECRET!,
            scope: ["openid", "profile", "email", "w_member_social"],
        },
    },
    databaseHooks: {
        account: {
            create: {
                before: async (account) => {
                    if (account.accessToken) account.accessToken = encrypt(account.accessToken);
                    if (account.refreshToken) account.refreshToken = encrypt(account.refreshToken);
                    return { data: account };
                },
            },
            update: {
                before: async (account) => {
                    if (account.accessToken) account.accessToken = encrypt(account.accessToken);
                    if (account.refreshToken) account.refreshToken = encrypt(account.refreshToken);
                    return { data: account };
                },
            },
        },
    },
});
