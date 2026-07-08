ALTER TABLE `clients` ADD `local_time` text;--> statement-breakpoint
ALTER TABLE `clients` ADD `phone_verified` integer;--> statement-breakpoint
ALTER TABLE `clients` ADD `avg_hourly_paid` real;--> statement-breakpoint
ALTER TABLE `clients` ADD `open_jobs` integer;--> statement-breakpoint
ALTER TABLE `clients` ADD `history_json` text;--> statement-breakpoint
ALTER TABLE `clients` ADD `other_jobs_json` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `project_type` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `connects_required` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `proposals_range` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `last_viewed_by_client` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `interviewing` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `invites_sent` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `unanswered_invites` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `job_url` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `detail_scraped` integer DEFAULT false;