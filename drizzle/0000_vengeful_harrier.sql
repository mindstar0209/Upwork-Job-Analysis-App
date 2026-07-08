CREATE TABLE `clients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`upwork_client_id` text,
	`name` text,
	`country` text,
	`city` text,
	`total_spent` real DEFAULT 0,
	`total_hires` integer DEFAULT 0,
	`total_jobs_posted` integer DEFAULT 0,
	`hire_rate` real DEFAULT 0,
	`payment_verified` integer DEFAULT false,
	`rating` real DEFAULT 0,
	`reviews_count` integer DEFAULT 0,
	`member_since` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clients_upwork_client_id_unique` ON `clients` (`upwork_client_id`);--> statement-breakpoint
CREATE TABLE `job_skills` (
	`job_id` integer NOT NULL,
	`skill_id` integer NOT NULL,
	PRIMARY KEY(`job_id`, `skill_id`),
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`upwork_id` text,
	`title` text NOT NULL,
	`description` text DEFAULT '',
	`job_type` text DEFAULT 'hourly' NOT NULL,
	`hourly_budget_min` real,
	`hourly_budget_max` real,
	`fixed_budget` real,
	`currency` text DEFAULT 'USD',
	`experience_level` text,
	`duration` text,
	`workload` text,
	`category` text,
	`subcategory` text,
	`total_applicants` integer DEFAULT 0,
	`status` text DEFAULT 'saved' NOT NULL,
	`client_id` integer,
	`raw_json` text,
	`posted_at` integer,
	`saved_at` integer DEFAULT (unixepoch()),
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jobs_upwork_id_unique` ON `jobs` (`upwork_id`);--> statement-breakpoint
CREATE INDEX `jobs_category_idx` ON `jobs` (`category`);--> statement-breakpoint
CREATE INDEX `jobs_status_idx` ON `jobs` (`status`);--> statement-breakpoint
CREATE INDEX `jobs_posted_idx` ON `jobs` (`posted_at`);--> statement-breakpoint
CREATE TABLE `searches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`label` text NOT NULL,
	`query` text,
	`filters_json` text,
	`last_run_at` integer,
	`created_at` integer DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY DEFAULT 1 NOT NULL,
	`client_key` text,
	`client_secret` text,
	`access_token` text,
	`refresh_token` text,
	`token_expires_at` integer,
	`organization_id` text,
	`last_synced_at` integer
);
--> statement-breakpoint
CREATE TABLE `skills` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `skills_name_unique` ON `skills` (`name`);