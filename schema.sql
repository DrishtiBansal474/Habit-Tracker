CREATE DATABASE IF NOT EXISTS habitflow
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE habitflow;

CREATE TABLE IF NOT EXISTS settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  user_name VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS habits (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  icon VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS completions (
  habit_id CHAR(36) NOT NULL,
  completed_on DATE NOT NULL,
  PRIMARY KEY (habit_id, completed_on),
  CONSTRAINT fk_completions_habit
    FOREIGN KEY (habit_id) REFERENCES habits(id)
    ON DELETE CASCADE
);

INSERT INTO settings (id, user_name)
VALUES (1, 'Drishti')
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO habits (id, name, icon)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'Drink 8 glasses of water', 'water'),
  ('00000000-0000-4000-8000-000000000002', 'Morning exercise', 'exercise'),
  ('00000000-0000-4000-8000-000000000003', 'Read for 20 minutes', 'read')
ON DUPLICATE KEY UPDATE id = id;
