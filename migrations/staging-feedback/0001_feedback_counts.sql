CREATE TABLE feedback_counts (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  likes INTEGER NOT NULL DEFAULT 0,
  dislikes INTEGER NOT NULL DEFAULT 0
);

INSERT INTO feedback_counts (id, likes, dislikes) VALUES (1, 0, 0);
