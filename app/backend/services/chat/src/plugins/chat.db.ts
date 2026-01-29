import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "db", "chat.sqlite");

export const db = new Database(dbPath);

db.exec(`
  -- Users (from User Service)
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    bg_photo_url TEXT,
    bio TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    profileVisibility BOOLEAN DEFAULT true,
    showNotifications BOOLEAN DEFAULT true
  );

  -- Messages
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    received_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,  
    FOREIGN KEY (received_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- Relationships
  CREATE TABLE IF NOT EXISTS relationships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER NOT NULL,
    user2_id INTEGER NOT NULL,
    type VARCHAR(20) NOT NULL CHECK(type IN ('friend', 'blocked', 'pending')),
    blocked_by_user_id INTEGER,
    sender_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    user1_unseen_messages INTEGER NOT NULL DEFAULT 0,
    user2_unseen_messages INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user1_id, user2_id),
    FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (blocked_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);
