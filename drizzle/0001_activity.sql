CREATE TABLE activity(id INTEGER PRIMARY KEY, login TEXT NOT NULL, action TEXT NOT NULL, happened INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX activity_by_login ON activity(login,action,happened);
