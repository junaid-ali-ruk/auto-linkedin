import { pgTable, text, integer, timestamp, boolean, uuid, jsonb, pgEnum, index } from "drizzle-orm/pg-core";

export const postStatusEnum = pgEnum("post_status", ["draft", "scheduled", "published", "failed"]);
export const toneEnum = pgEnum("tone", ["professional", "casual", "storytelling"]);

export const users = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").notNull(),
	image: text("image"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull()
});

export const sessions = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expires_at").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id").notNull().references(() => users.id)
}, (table) => [
	index("session_user_idx").on(table.userId)
]);

export const accounts = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id").notNull().references(() => users.id),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull()
}, (table) => [
	index("account_user_idx").on(table.userId)
]);

export const verifications = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at"),
	updatedAt: timestamp("updated_at")
});

export const presets = pgTable("preset", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    name: text("name").notNull(),
    description: text("description"),
    tone: toneEnum("tone").default("professional").notNull(),
    keywords: text("keywords").array(),
    instructions: text("instructions"),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => [
    index("preset_user_idx").on(table.userId)
]);

export const posts = pgTable("post", {
	id: uuid("id").defaultRandom().primaryKey(),
	userId: text("user_id").notNull().references(() => users.id),
    title: text("title"),
	content: text("content").notNull(),
	scheduledFor: timestamp("scheduled_for").notNull(),
	status: postStatusEnum("status").default("draft").notNull(),
	publishedAt: timestamp("published_at"),
	errorMessage: text("error_message"),
    metadata: jsonb("metadata").$type<{
        linkedinPostId?: string;
        variantIndex?: number;
        topic?: string;
    }>(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull()
}, (table) => [
	index("post_user_idx").on(table.userId),
	index("post_status_idx").on(table.status),
    index("post_scheduled_idx").on(table.scheduledFor)
]);
