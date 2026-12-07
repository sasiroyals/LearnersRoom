-- Copperline Supply: a fictional distributor with three warehouses. Every name and number here is invented for teaching.
CREATE TABLE suppliers (
  supplier_id   integer PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  country       text NOT NULL,
  lead_days     integer NOT NULL
);
CREATE TABLE warehouses (
  warehouse_id  integer PRIMARY KEY,
  code          char(3) NOT NULL UNIQUE,
  city          text NOT NULL,
  capacity      integer NOT NULL
);
CREATE TABLE items (
  sku           text PRIMARY KEY,
  name          text NOT NULL,
  supplier_id   integer NOT NULL REFERENCES suppliers(supplier_id),
  unit_cost     numeric(8,2) NOT NULL,
  weight_kg     numeric(6,2) NOT NULL,
  reorder_at    integer NOT NULL
);
CREATE TABLE stock (
  warehouse_id  integer NOT NULL REFERENCES warehouses(warehouse_id),
  sku           text NOT NULL REFERENCES items(sku),
  on_hand       integer NOT NULL CHECK (on_hand >= 0),
  reserved      integer NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  PRIMARY KEY (warehouse_id, sku),
  CHECK (reserved <= on_hand)
);
CREATE TABLE movements (
  movement_id   integer PRIMARY KEY,
  warehouse_id  integer NOT NULL REFERENCES warehouses(warehouse_id),
  sku           text NOT NULL REFERENCES items(sku),
  change        integer NOT NULL CHECK (change <> 0),
  reason        text NOT NULL CHECK (reason IN ('received','picked','damaged','counted','moved')),
  moved_at      timestamp NOT NULL
);

INSERT INTO suppliers VALUES (1,'Kestrel Tools','Germany',12),(2,'Mapleforge','Canada',9),(3,'Saffron Textiles','India',21),
  (4,'Bluefin Plastics','Vietnam',28),(5,'Granite & Co','Italy',15);
INSERT INTO warehouses VALUES (1,'HRB','Harbourton',12000),(2,'FLB','Fellbridge',8000),(3,'WYN','Wynmere',5000);

INSERT INTO items VALUES
  ('KT-100','Socket set',1,31.20,2.40,40),('KT-205','Torque wrench',1,58.00,1.90,15),('KT-310','Drill bits (20)',1,12.40,0.60,60),
  ('MF-010','Maple cutting board',2,14.10,1.20,50),('MF-022','Oak shelf',2,27.75,4.80,20),('MF-031','Birch crate',2,9.30,2.10,80),
  ('ST-501','Cotton apron',3,6.20,0.30,100),('ST-517','Wool throw',3,22.60,1.10,30),('ST-530','Canvas tote',3,3.90,0.20,150),
  ('BP-701','Storage bin 30L',4,4.75,0.90,120),('BP-715','Watering can',4,5.10,0.70,90),('BP-722','Crate lid',4,1.20,0.20,200),
  ('GC-901','Marble coaster (4)',5,11.80,1.40,40),('GC-918','Stone mortar',5,19.90,3.30,25);

INSERT INTO stock
SELECT w.warehouse_id, i.sku,
       (length(i.sku) * 37 + w.warehouse_id * 53 + ascii(substr(i.sku, 4, 1)) * 7) % 260,
       0
FROM warehouses w CROSS JOIN items i
WHERE (w.warehouse_id + ascii(substr(i.sku, 6, 1))) % 4 <> 0;
UPDATE stock SET reserved = on_hand / 5 WHERE on_hand > 0 AND (warehouse_id + on_hand) % 3 = 0;

INSERT INTO movements
SELECT g, s.warehouse_id, s.sku,
       CASE WHEN g % 5 = 0 THEN 40 + g % 30 WHEN g % 17 = 0 THEN -(1 + g % 3) ELSE -(1 + (g * 7) % 12) END,
       CASE WHEN g % 5 = 0 THEN 'received' WHEN g % 17 = 0 THEN 'damaged' WHEN g % 23 = 0 THEN 'counted' ELSE 'picked' END,
       timestamp '2025-04-01 07:00' + g * interval '3 hours 20 minutes'
FROM generate_series(1, 150) AS g
JOIN LATERAL (SELECT warehouse_id, sku FROM stock ORDER BY warehouse_id, sku OFFSET (g * 7) % (SELECT count(*) FROM stock) LIMIT 1) s ON true;
