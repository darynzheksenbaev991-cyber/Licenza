CREATE TABLE accounts(login TEXT PRIMARY KEY,name TEXT,role INTEGER,salt TEXT,hash TEXT,fail INTEGER DEFAULT 0,untilTime INTEGER DEFAULT 0);
--> statement-breakpoint
CREATE TABLE sessions(token TEXT PRIMARY KEY,login TEXT,expires INTEGER,visitor TEXT);
--> statement-breakpoint
CREATE TABLE records(id INTEGER PRIMARY KEY,data TEXT,rev INTEGER);
