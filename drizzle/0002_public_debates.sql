ALTER TABLE `rooms` ADD `listed_at` integer;--> statement-breakpoint
ALTER TABLE `rooms` ADD `listing` text;--> statement-breakpoint
CREATE INDEX `rooms_listed_at` ON `rooms` (`listed_at`);