-- Murmur: a fictional small social network. Every user and post here is invented for teaching.
CREATE TABLE users (
  user_id       integer PRIMARY KEY,
  handle        text NOT NULL UNIQUE,
  display_name  text NOT NULL,
  joined_at     timestamp NOT NULL,
  verified      boolean NOT NULL DEFAULT false
);
CREATE TABLE follows (
  follower_id   integer NOT NULL REFERENCES users(user_id),
  followee_id   integer NOT NULL REFERENCES users(user_id),
  since         timestamp NOT NULL,
  PRIMARY KEY (follower_id, followee_id),
  CHECK (follower_id <> followee_id)
);
CREATE TABLE posts (
  post_id       integer PRIMARY KEY,
  author_id     integer NOT NULL REFERENCES users(user_id),
  body          text NOT NULL,
  posted_at     timestamp NOT NULL,
  reply_to      integer REFERENCES posts(post_id)
);
CREATE TABLE likes (
  user_id       integer NOT NULL REFERENCES users(user_id),
  post_id       integer NOT NULL REFERENCES posts(post_id),
  liked_at      timestamp NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE TABLE tags (
  post_id       integer NOT NULL REFERENCES posts(post_id),
  tag           text NOT NULL,
  PRIMARY KEY (post_id, tag)
);

INSERT INTO users VALUES
  (1,'@kiteflyer','Ama Boateng','2024-01-02 10:00',true),(2,'@quietfox','Ben Kühn','2024-01-05 18:20',false),
  (3,'@tidepool','Carmen Ruiz','2024-01-19 07:45',true),(4,'@rootcellar','Dag Eriksen','2024-02-11 21:10',false),
  (5,'@lanternfish','Eun-ji Song','2024-03-03 12:00',false),(6,'@papercrane','Fatima Zahra','2024-03-22 09:30',true),
  (7,'@slowbrew','Gus Hartley','2024-04-14 16:05',false),(8,'@northstar','Hedda Lund','2024-05-01 08:15',false),
  (9,'@mossgarden','Ivo Petrov','2024-06-09 19:40',false),(10,'@saltmarsh','Jia Hui Tan','2024-07-27 11:25',true),
  (11,'@inkwell','Kofi Mensah','2024-09-13 14:50',false),(12,'@glasshouse','Lucie Moreau','2024-11-30 20:00',false);

INSERT INTO follows
SELECT a.user_id, b.user_id, greatest(a.joined_at, b.joined_at) + ((a.user_id * b.user_id) % 40) * interval '1 day'
FROM users a JOIN users b ON a.user_id <> b.user_id
WHERE (a.user_id * 3 + b.user_id * 5) % 7 < 3 OR b.user_id IN (1, 3);

INSERT INTO posts
SELECT g,
       1 + (g * 5) % 12,
       (ARRAY['First frost on the allotment this morning.','Tried a new bread recipe; the crust cracked beautifully.',
              'Anyone else counting birds this weekend?','Finished the long trail, legs are jelly.',
              'Small win: fixed the squeaky gate.','Reading by lantern light tonight.',
              'The tide came in faster than the chart said.','New sketchbook, first page is always the hardest.'])[1 + g % 8],
       timestamp '2025-02-01 08:00' + g * interval '7 hours 13 minutes',
       CASE WHEN g > 10 AND g % 4 = 0 THEN g - 1 - (g % 7) END
FROM generate_series(1, 64) AS g;

INSERT INTO likes
SELECT u.user_id, p.post_id, p.posted_at + ((u.user_id * 13 + p.post_id) % 50) * interval '10 minutes'
FROM users u JOIN posts p ON u.user_id <> p.author_id
WHERE (u.user_id * 7 + p.post_id * 3) % 5 = 0 OR (p.post_id % 9 = 0 AND u.user_id % 2 = 0);

INSERT INTO tags
SELECT post_id, t FROM posts
CROSS JOIN LATERAL (VALUES (CASE WHEN post_id % 8 IN (0, 6) THEN 'outdoors' WHEN post_id % 8 IN (1, 4) THEN 'home' ELSE 'life' END),
                           (CASE WHEN post_id % 3 = 0 THEN 'weekend' END)) AS v(t)
WHERE t IS NOT NULL;
