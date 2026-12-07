-- Harbour Mutual: a fictional bank. Every name and number here is invented for teaching.
CREATE TABLE branches (
  branch_id     integer PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  city          text NOT NULL
);
CREATE TABLE clients (
  client_id     integer PRIMARY KEY,
  full_name     text NOT NULL,
  born_on       date NOT NULL,
  home_branch   integer NOT NULL REFERENCES branches(branch_id)
);
CREATE TABLE accounts (
  account_id    integer PRIMARY KEY,
  client_id     integer NOT NULL REFERENCES clients(client_id),
  kind          text NOT NULL CHECK (kind IN ('current','savings','loan')),
  opened_on     date NOT NULL,
  balance       numeric(12,2) NOT NULL,
  overdraft     numeric(10,2) NOT NULL DEFAULT 0,
  closed_on     date,
  version       integer NOT NULL DEFAULT 1
);
CREATE TABLE transfers (
  transfer_id   integer PRIMARY KEY,
  from_account  integer REFERENCES accounts(account_id),
  to_account    integer REFERENCES accounts(account_id),
  amount        numeric(12,2) NOT NULL CHECK (amount > 0),
  made_at       timestamp NOT NULL,
  memo          text,
  CHECK (from_account IS NOT NULL OR to_account IS NOT NULL),
  CHECK (from_account IS DISTINCT FROM to_account)
);

INSERT INTO branches VALUES (1,'Quayside','Harbourton'),(2,'Old Mill','Harbourton'),(3,'Northgate','Fellbridge'),(4,'Lakeview','Wynmere');

INSERT INTO clients VALUES
  (1,'Ada Kowalczyk','1988-04-02',1),(2,'Bruno Salgado','1975-11-19',1),(3,'Cleo Fontaine','1999-07-30',2),
  (4,'Dmitri Volkov','1964-01-08',3),(5,'Esi Owusu','1991-09-12',2),(6,'Finn Gallagher','2002-03-25',4),
  (7,'Gaia Romano','1983-06-17',3),(8,'Hamza Qureshi','1970-12-01',1),(9,'Isla Brodie','1995-02-14',4),
  (10,'Jae-won Park','1986-08-08',2),(11,'Kalani Kahale','1979-05-21',3),(12,'Lior Ben-David','2000-10-10',4);

INSERT INTO accounts VALUES
  (101,1,'current','2019-03-01',2450.00,500,NULL,1),(102,1,'savings','2020-06-15',18200.00,0,NULL,1),
  (103,2,'current','2015-09-20',310.40,1000,NULL,1),(104,2,'loan','2022-01-10',-12000.00,0,NULL,1),
  (105,3,'current','2021-11-05',95.10,250,NULL,1),(106,4,'current','2010-04-30',7800.00,2000,NULL,1),
  (107,4,'savings','2010-04-30',64000.00,0,NULL,1),(108,5,'current','2018-02-14',1200.00,500,NULL,1),
  (109,6,'current','2023-08-01',40.00,0,NULL,1),(110,7,'current','2016-12-12',5300.75,1500,NULL,1),
  (111,7,'savings','2017-01-01',9100.00,0,'2025-06-30',1),(112,8,'current','2012-07-07',880.00,500,NULL,1),
  (113,9,'savings','2024-02-29',3000.00,0,NULL,1),(114,10,'current','2019-10-10',15.00,300,NULL,1),
  (115,11,'current','2014-05-05',22100.00,3000,NULL,1),(116,12,'current','2025-01-20',600.00,0,NULL,1);

-- 120 transfers in a fixed pattern; a NULL side is a cash deposit (from) or a withdrawal (to)
INSERT INTO transfers
SELECT g,
       CASE WHEN g % 9 = 0 THEN NULL ELSE 101 + (g * 5) % 16 END,
       CASE WHEN g % 10 = 0 THEN NULL ELSE 101 + (g * 5 + 3 + g % 4) % 16 END,
       round((10 + (g * 47) % 900 + (g % 7) * 0.25)::numeric, 2),
       timestamp '2025-01-02 08:30' + g * interval '2 days 3 hours',
       CASE WHEN g % 4 = 0 THEN 'rent' WHEN g % 5 = 0 THEN 'groceries' WHEN g % 7 = 0 THEN 'gift' END
FROM generate_series(1, 120) AS g
WHERE NOT (g % 9 = 0 AND g % 10 = 0);
