CREATE TABLE `presence` (
	`room` text NOT NULL,
	`author` text NOT NULL,
	`expires` integer NOT NULL,
	PRIMARY KEY(`room`, `author`)
);
--> statement-breakpoint
CREATE INDEX `presence_expires` ON `presence` (`expires`);