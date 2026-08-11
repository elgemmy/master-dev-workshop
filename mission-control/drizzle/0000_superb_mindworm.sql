CREATE TABLE `tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text NOT NULL,
	`source` text NOT NULL,
	`person` text DEFAULT 'You' NOT NULL,
	`due_at` text NOT NULL,
	`source_id` text NOT NULL,
	`waiting_on` text,
	`url` text DEFAULT '#' NOT NULL,
	`is_manual` integer DEFAULT false NOT NULL
);
