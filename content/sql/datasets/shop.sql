-- Lumen Goods: a fictional online shop. Every name and number here is invented for teaching.
CREATE TABLE categories (
  category_id   integer PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  parent_id     integer REFERENCES categories(category_id)
);
CREATE TABLE customers (
  customer_id   integer PRIMARY KEY,
  full_name     text NOT NULL,
  email         text NOT NULL UNIQUE,
  city          text,
  joined_on     date NOT NULL,
  referred_by   integer REFERENCES customers(customer_id)
);
CREATE TABLE products (
  product_id    integer PRIMARY KEY,
  name          text NOT NULL,
  category_id   integer NOT NULL REFERENCES categories(category_id),
  price         numeric(8,2) NOT NULL CHECK (price > 0),
  stock         integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  discontinued  boolean NOT NULL DEFAULT false
);
CREATE TABLE orders (
  order_id      integer PRIMARY KEY,
  customer_id   integer NOT NULL REFERENCES customers(customer_id),
  ordered_at    timestamp NOT NULL,
  status        text NOT NULL CHECK (status IN ('placed','shipped','delivered','cancelled','returned')),
  coupon        text
);
CREATE TABLE order_items (
  order_id      integer NOT NULL REFERENCES orders(order_id),
  product_id    integer NOT NULL REFERENCES products(product_id),
  quantity      integer NOT NULL CHECK (quantity > 0),
  unit_price    numeric(8,2) NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
CREATE TABLE reviews (
  review_id     integer PRIMARY KEY,
  product_id    integer NOT NULL REFERENCES products(product_id),
  customer_id   integer NOT NULL REFERENCES customers(customer_id),
  stars         smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
  written_on    date NOT NULL,
  UNIQUE (product_id, customer_id)
);

INSERT INTO categories VALUES
  (1,'Home',NULL),(2,'Kitchen',1),(3,'Lighting',1),(4,'Outdoors',NULL),(5,'Camping',4),
  (6,'Garden',4),(7,'Stationery',NULL),(8,'Notebooks',7),(9,'Pens',7),(10,'Gifts',NULL);

INSERT INTO customers VALUES
  (1,'Amara Okafor','amara.okafor@example.com','Lagos','2024-01-14',NULL),
  (2,'Bastian Holm','bastian.holm@example.com','Oslo','2024-02-03',NULL),
  (3,'Chiara Benedetti','chiara.b@example.com','Turin','2024-02-21',1),
  (4,'Dev Raman','dev.raman@example.com','Pune','2024-03-09',NULL),
  (5,'Elif Yildiz','elif.yildiz@example.com','Izmir','2024-03-30',2),
  (6,'Farid Haddad','farid.h@example.com',NULL,'2024-04-12',NULL),
  (7,'Greta Lind','greta.lind@example.com','Oslo','2024-05-02',2),
  (8,'Hiro Tanabe','hiro.tanabe@example.com','Osaka','2024-05-19',NULL),
  (9,'Ines Carvalho','ines.c@example.com','Porto','2024-06-07',3),
  (10,'Jonah Mbeki','jonah.mbeki@example.com','Durban','2024-06-28',NULL),
  (11,'Kavya Iyer','kavya.iyer@example.com','Pune','2024-07-15',4),
  (12,'Luca Moretti','luca.moretti@example.com','Turin','2024-08-01',3),
  (13,'Mei Lin Zhou','meilin.zhou@example.com','Chengdu','2024-08-22',NULL),
  (14,'Noor Rahman','noor.rahman@example.com',NULL,'2024-09-10',6),
  (15,'Oskar Wren','oskar.wren@example.com','Leeds','2024-10-04',NULL),
  (16,'Priya Desai','priya.desai@example.com','Pune','2024-10-27',11),
  (17,'Quinn Avery','quinn.avery@example.com','Leeds','2024-11-18',15),
  (18,'Rosa Delgado','rosa.delgado@example.com','Lima','2024-12-05',NULL),
  (19,'Sefa Mensah','sefa.mensah@example.com','Accra','2025-01-09',1),
  (20,'Tomas Novak','tomas.novak@example.com','Brno','2025-02-14',NULL);

INSERT INTO products VALUES
  (1,'Linen tea towel',2,9.50,120,false),(2,'Cast-iron pan',2,42.00,18,false),(3,'Bamboo spoon set',2,12.75,64,false),
  (4,'Ceramic pour-over',2,24.00,0,false),(5,'Paper lantern',3,15.00,40,false),(6,'Brass desk lamp',3,68.00,7,false),
  (7,'Warm LED string',3,19.99,85,false),(8,'Two-person tent',5,129.00,9,false),(9,'Trail stove',5,54.50,22,false),
  (10,'Insulated flask',5,27.00,51,false),(11,'Seed starter kit',6,18.25,33,false),(12,'Pruning shears',6,23.40,0,true),
  (13,'Dot-grid notebook',8,11.00,200,false),(14,'Pocket journal',8,7.50,150,false),(15,'Fineliner pack',9,8.90,300,false),
  (16,'Fountain pen',9,36.00,25,false),(17,'Gift card 25',10,25.00,999,false),(18,'Wrapping kit',10,6.40,0,true);

-- 60 orders spread over 2025, placed by customers in a fixed pattern
INSERT INTO orders
SELECT g,
       1 + (g * 7) % 20,
       timestamp '2025-01-03 09:00' + (g * 5) * interval '1 day' + ((g * 37) % 600) * interval '1 minute',
       CASE WHEN g % 11 = 0 THEN 'cancelled' WHEN g % 13 = 0 THEN 'returned'
            WHEN g > 54 THEN 'placed' WHEN g > 50 THEN 'shipped' ELSE 'delivered' END,
       CASE WHEN g % 6 = 0 THEN 'WELCOME10' WHEN g % 15 = 0 THEN 'SPRING5' END
FROM generate_series(1, 60) AS g;

-- 1 to 3 lines per order
INSERT INTO order_items
SELECT o.order_id, p.product_id, 1 + (o.order_id + p.product_id) % 3, p.price
FROM orders o
JOIN products p ON p.product_id IN (1 + (o.order_id * 5) % 18, 1 + (o.order_id * 11 + 3) % 18, 1 + (o.order_id * 13 + 7) % 18)
WHERE p.product_id <> 1 + (o.order_id * 13 + 7) % 18 OR o.order_id % 2 = 0
ON CONFLICT DO NOTHING;

INSERT INTO reviews
SELECT row_number() OVER (ORDER BY o.order_id, oi.product_id), oi.product_id, o.customer_id,
       1 + (o.order_id * 3 + oi.product_id) % 5, (o.ordered_at + interval '9 days')::date
FROM orders o JOIN order_items oi USING (order_id)
WHERE o.status = 'delivered' AND (o.order_id + oi.product_id) % 2 = 0
ON CONFLICT DO NOTHING;
