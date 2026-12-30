import {
  dbHero,
  dbMachine,
  dbMorph
} from "./c.QAXUBL3Y.js";
import {
  SQL_CONCEPTS
} from "./c.ET5QS67K.js";
import {
  DS_EASE,
  DS_ICON,
  IQ_ANS,
  IQ_RATE,
  dsCodeHidden,
  dsReduce,
  iqJ,
  iqSet,
  kitGuessGate,
  kitQuizGuess
} from "./c.RWPEW3MO.js";
import {
  SQL_INTERVIEW
} from "./c.XGWUEWUH.js";
import {
  SQL_PROBLEMS
} from "./c.6IKQB44I.js";

// src/js/gen/sql.SQL_DATASETS.js
var SQL_DATASETS = [{ "id": "shop", "title": "Online shop", "name": "Lumen Goods", "blurb": "Customers, products in nested categories, orders, order lines and reviews.", "tables": ["customers", "categories", "products", "orders", "order_items", "reviews"], "tweak": "UPDATE products SET price = price + 2.25, stock = stock + 3 WHERE product_id % 3 = 0;\nUPDATE orders SET status = 'cancelled' WHERE order_id IN (5, 23);\nINSERT INTO customers VALUES (21, 'Una Petrova', 'una.petrova@example.com', 'Bergen', '2025-03-01', 7),\n  (22, 'Varun Shetty', 'varun.shetty@example.com', 'Pune', '2024-12-20', NULL), (23, 'Wren Ashdown', 'wren.ashdown@example.com', NULL, '2025-04-04', NULL);\nINSERT INTO products VALUES (19, 'Clay planter', 6, 14.00, 12, false);\nINSERT INTO orders VALUES (61, 21, '2025-08-15 11:20', 'delivered', 'SPRING5'), (62, 9, '2025-12-30 10:00', 'placed', NULL);\nINSERT INTO order_items VALUES (61, 2, 1, 42.00), (61, 13, 3, 11.00);\nINSERT INTO reviews SELECT max(review_id) + 1, 2, 21, 2, '2025-08-24' FROM reviews;\nDELETE FROM reviews WHERE review_id = 3;\n", "sql": "-- Lumen Goods: a fictional online shop. Every name and number here is invented for teaching.\nCREATE TABLE categories (\n  category_id   integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  parent_id     integer REFERENCES categories(category_id)\n);\nCREATE TABLE customers (\n  customer_id   integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  email         text NOT NULL UNIQUE,\n  city          text,\n  joined_on     date NOT NULL,\n  referred_by   integer REFERENCES customers(customer_id)\n);\nCREATE TABLE products (\n  product_id    integer PRIMARY KEY,\n  name          text NOT NULL,\n  category_id   integer NOT NULL REFERENCES categories(category_id),\n  price         numeric(8,2) NOT NULL CHECK (price > 0),\n  stock         integer NOT NULL DEFAULT 0 CHECK (stock >= 0),\n  discontinued  boolean NOT NULL DEFAULT false\n);\nCREATE TABLE orders (\n  order_id      integer PRIMARY KEY,\n  customer_id   integer NOT NULL REFERENCES customers(customer_id),\n  ordered_at    timestamp NOT NULL,\n  status        text NOT NULL CHECK (status IN ('placed','shipped','delivered','cancelled','returned')),\n  coupon        text\n);\nCREATE TABLE order_items (\n  order_id      integer NOT NULL REFERENCES orders(order_id),\n  product_id    integer NOT NULL REFERENCES products(product_id),\n  quantity      integer NOT NULL CHECK (quantity > 0),\n  unit_price    numeric(8,2) NOT NULL,\n  PRIMARY KEY (order_id, product_id)\n);\nCREATE TABLE reviews (\n  review_id     integer PRIMARY KEY,\n  product_id    integer NOT NULL REFERENCES products(product_id),\n  customer_id   integer NOT NULL REFERENCES customers(customer_id),\n  stars         smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),\n  written_on    date NOT NULL,\n  UNIQUE (product_id, customer_id)\n);\n\nINSERT INTO categories VALUES\n  (1,'Home',NULL),(2,'Kitchen',1),(3,'Lighting',1),(4,'Outdoors',NULL),(5,'Camping',4),\n  (6,'Garden',4),(7,'Stationery',NULL),(8,'Notebooks',7),(9,'Pens',7),(10,'Gifts',NULL);\n\nINSERT INTO customers VALUES\n  (1,'Amara Okafor','amara.okafor@example.com','Lagos','2024-01-14',NULL),\n  (2,'Bastian Holm','bastian.holm@example.com','Oslo','2024-02-03',NULL),\n  (3,'Chiara Benedetti','chiara.b@example.com','Turin','2024-02-21',1),\n  (4,'Dev Raman','dev.raman@example.com','Pune','2024-03-09',NULL),\n  (5,'Elif Yildiz','elif.yildiz@example.com','Izmir','2024-03-30',2),\n  (6,'Farid Haddad','farid.h@example.com',NULL,'2024-04-12',NULL),\n  (7,'Greta Lind','greta.lind@example.com','Oslo','2024-05-02',2),\n  (8,'Hiro Tanabe','hiro.tanabe@example.com','Osaka','2024-05-19',NULL),\n  (9,'Ines Carvalho','ines.c@example.com','Porto','2024-06-07',3),\n  (10,'Jonah Mbeki','jonah.mbeki@example.com','Durban','2024-06-28',NULL),\n  (11,'Kavya Iyer','kavya.iyer@example.com','Pune','2024-07-15',4),\n  (12,'Luca Moretti','luca.moretti@example.com','Turin','2024-08-01',3),\n  (13,'Mei Lin Zhou','meilin.zhou@example.com','Chengdu','2024-08-22',NULL),\n  (14,'Noor Rahman','noor.rahman@example.com',NULL,'2024-09-10',6),\n  (15,'Oskar Wren','oskar.wren@example.com','Leeds','2024-10-04',NULL),\n  (16,'Priya Desai','priya.desai@example.com','Pune','2024-10-27',11),\n  (17,'Quinn Avery','quinn.avery@example.com','Leeds','2024-11-18',15),\n  (18,'Rosa Delgado','rosa.delgado@example.com','Lima','2024-12-05',NULL),\n  (19,'Sefa Mensah','sefa.mensah@example.com','Accra','2025-01-09',1),\n  (20,'Tomas Novak','tomas.novak@example.com','Brno','2025-02-14',NULL);\n\nINSERT INTO products VALUES\n  (1,'Linen tea towel',2,9.50,120,false),(2,'Cast-iron pan',2,42.00,18,false),(3,'Bamboo spoon set',2,12.75,64,false),\n  (4,'Ceramic pour-over',2,24.00,0,false),(5,'Paper lantern',3,15.00,40,false),(6,'Brass desk lamp',3,68.00,7,false),\n  (7,'Warm LED string',3,19.99,85,false),(8,'Two-person tent',5,129.00,9,false),(9,'Trail stove',5,54.50,22,false),\n  (10,'Insulated flask',5,27.00,51,false),(11,'Seed starter kit',6,18.25,33,false),(12,'Pruning shears',6,23.40,0,true),\n  (13,'Dot-grid notebook',8,11.00,200,false),(14,'Pocket journal',8,7.50,150,false),(15,'Fineliner pack',9,8.90,300,false),\n  (16,'Fountain pen',9,36.00,25,false),(17,'Gift card 25',10,25.00,999,false),(18,'Wrapping kit',10,6.40,0,true);\n\n-- 60 orders spread over 2025, placed by customers in a fixed pattern\nINSERT INTO orders\nSELECT g,\n       1 + (g * 7) % 20,\n       timestamp '2025-01-03 09:00' + (g * 5) * interval '1 day' + ((g * 37) % 600) * interval '1 minute',\n       CASE WHEN g % 11 = 0 THEN 'cancelled' WHEN g % 13 = 0 THEN 'returned'\n            WHEN g > 54 THEN 'placed' WHEN g > 50 THEN 'shipped' ELSE 'delivered' END,\n       CASE WHEN g % 6 = 0 THEN 'WELCOME10' WHEN g % 15 = 0 THEN 'SPRING5' END\nFROM generate_series(1, 60) AS g;\n\n-- 1 to 3 lines per order\nINSERT INTO order_items\nSELECT o.order_id, p.product_id, 1 + (o.order_id + p.product_id) % 3, p.price\nFROM orders o\nJOIN products p ON p.product_id IN (1 + (o.order_id * 5) % 18, 1 + (o.order_id * 11 + 3) % 18, 1 + (o.order_id * 13 + 7) % 18)\nWHERE p.product_id <> 1 + (o.order_id * 13 + 7) % 18 OR o.order_id % 2 = 0\nON CONFLICT DO NOTHING;\n\nINSERT INTO reviews\nSELECT row_number() OVER (ORDER BY o.order_id, oi.product_id), oi.product_id, o.customer_id,\n       1 + (o.order_id * 3 + oi.product_id) % 5, (o.ordered_at + interval '9 days')::date\nFROM orders o JOIN order_items oi USING (order_id)\nWHERE o.status = 'delivered' AND (o.order_id + oi.product_id) % 2 = 0\nON CONFLICT DO NOTHING;\n" }, { "id": "bank", "title": "Bank", "name": "Harbour Mutual", "blurb": "Branches, clients, current, savings and loan accounts, and the transfers between them.", "tables": ["branches", "clients", "accounts", "transfers"], "tweak": "UPDATE accounts SET balance = round(balance * 1.1, 2) WHERE account_id % 2 = 0;\nINSERT INTO clients VALUES (13, 'Mira Solberg', '1993-03-03', 2);\nINSERT INTO accounts VALUES (117, 13, 'current', '2025-04-01', 730.00, 200, NULL, 1);\nINSERT INTO transfers SELECT max(transfer_id) + 1, 117, 101, 950.00, '2025-07-01 09:00', 'rent' FROM transfers;\nINSERT INTO transfers SELECT max(transfer_id) + 1, NULL, 117, 300.00, '2025-07-02 12:00', NULL FROM transfers;\nINSERT INTO transfers SELECT max(transfer_id) + 1, 103, 105, 42.00, '2025-07-10 14:00', 'gift' FROM transfers;\nDELETE FROM transfers WHERE transfer_id = 7;\n", "sql": "-- Harbour Mutual: a fictional bank. Every name and number here is invented for teaching.\nCREATE TABLE branches (\n  branch_id     integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  city          text NOT NULL\n);\nCREATE TABLE clients (\n  client_id     integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  born_on       date NOT NULL,\n  home_branch   integer NOT NULL REFERENCES branches(branch_id)\n);\nCREATE TABLE accounts (\n  account_id    integer PRIMARY KEY,\n  client_id     integer NOT NULL REFERENCES clients(client_id),\n  kind          text NOT NULL CHECK (kind IN ('current','savings','loan')),\n  opened_on     date NOT NULL,\n  balance       numeric(12,2) NOT NULL,\n  overdraft     numeric(10,2) NOT NULL DEFAULT 0,\n  closed_on     date,\n  version       integer NOT NULL DEFAULT 1\n);\nCREATE TABLE transfers (\n  transfer_id   integer PRIMARY KEY,\n  from_account  integer REFERENCES accounts(account_id),\n  to_account    integer REFERENCES accounts(account_id),\n  amount        numeric(12,2) NOT NULL CHECK (amount > 0),\n  made_at       timestamp NOT NULL,\n  memo          text,\n  CHECK (from_account IS NOT NULL OR to_account IS NOT NULL),\n  CHECK (from_account IS DISTINCT FROM to_account)\n);\n\nINSERT INTO branches VALUES (1,'Quayside','Harbourton'),(2,'Old Mill','Harbourton'),(3,'Northgate','Fellbridge'),(4,'Lakeview','Wynmere');\n\nINSERT INTO clients VALUES\n  (1,'Ada Kowalczyk','1988-04-02',1),(2,'Bruno Salgado','1975-11-19',1),(3,'Cleo Fontaine','1999-07-30',2),\n  (4,'Dmitri Volkov','1964-01-08',3),(5,'Esi Owusu','1991-09-12',2),(6,'Finn Gallagher','2002-03-25',4),\n  (7,'Gaia Romano','1983-06-17',3),(8,'Hamza Qureshi','1970-12-01',1),(9,'Isla Brodie','1995-02-14',4),\n  (10,'Jae-won Park','1986-08-08',2),(11,'Kalani Kahale','1979-05-21',3),(12,'Lior Ben-David','2000-10-10',4);\n\nINSERT INTO accounts VALUES\n  (101,1,'current','2019-03-01',2450.00,500,NULL,1),(102,1,'savings','2020-06-15',18200.00,0,NULL,1),\n  (103,2,'current','2015-09-20',310.40,1000,NULL,1),(104,2,'loan','2022-01-10',-12000.00,0,NULL,1),\n  (105,3,'current','2021-11-05',95.10,250,NULL,1),(106,4,'current','2010-04-30',7800.00,2000,NULL,1),\n  (107,4,'savings','2010-04-30',64000.00,0,NULL,1),(108,5,'current','2018-02-14',1200.00,500,NULL,1),\n  (109,6,'current','2023-08-01',40.00,0,NULL,1),(110,7,'current','2016-12-12',5300.75,1500,NULL,1),\n  (111,7,'savings','2017-01-01',9100.00,0,'2025-06-30',1),(112,8,'current','2012-07-07',880.00,500,NULL,1),\n  (113,9,'savings','2024-02-29',3000.00,0,NULL,1),(114,10,'current','2019-10-10',15.00,300,NULL,1),\n  (115,11,'current','2014-05-05',22100.00,3000,NULL,1),(116,12,'current','2025-01-20',600.00,0,NULL,1);\n\n-- 120 transfers in a fixed pattern; a NULL side is a cash deposit (from) or a withdrawal (to)\nINSERT INTO transfers\nSELECT g,\n       CASE WHEN g % 9 = 0 THEN NULL ELSE 101 + (g * 5) % 16 END,\n       CASE WHEN g % 10 = 0 THEN NULL ELSE 101 + (g * 5 + 3 + g % 4) % 16 END,\n       round((10 + (g * 47) % 900 + (g % 7) * 0.25)::numeric, 2),\n       timestamp '2025-01-02 08:30' + g * interval '2 days 3 hours',\n       CASE WHEN g % 4 = 0 THEN 'rent' WHEN g % 5 = 0 THEN 'groceries' WHEN g % 7 = 0 THEN 'gift' END\nFROM generate_series(1, 120) AS g\nWHERE NOT (g % 9 = 0 AND g % 10 = 0);\n" }, { "id": "staff", "title": "Employees", "name": "Fernway Labs", "blurb": "Departments, people and who they report to, projects, assignments and salary history.", "tables": ["departments", "employees", "projects", "assignments", "salary_history"], "tweak": "UPDATE employees SET salary = salary + 3500 WHERE emp_id % 4 = 1;\nINSERT INTO employees VALUES (31, 'Pia Lindqvist', 1, 5, 'Engineer', '2025-05-12', 98000, NULL);\nINSERT INTO assignments VALUES (31, 3, 'engineer', 30), (7, 3, 'engineer', 15);\nINSERT INTO salary_history VALUES (31, '2025-05-12', 98000), (5, '2025-07-01', 190000);\nDELETE FROM assignments WHERE emp_id = 22 AND project_id = 6;\nINSERT INTO projects VALUES (9, 'Data platform', 1, '2025-05-01', NULL);\n", "sql": "-- Fernway Labs: a fictional company of 30 people. Every name and number here is invented for teaching.\nCREATE TABLE departments (\n  dept_id       integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  budget        numeric(12,2) NOT NULL\n);\nCREATE TABLE employees (\n  emp_id        integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  dept_id       integer REFERENCES departments(dept_id),\n  manager_id    integer REFERENCES employees(emp_id),\n  title         text NOT NULL,\n  hired_on      date NOT NULL,\n  salary        numeric(10,2) NOT NULL,\n  bonus         numeric(10,2)\n);\nCREATE TABLE projects (\n  project_id    integer PRIMARY KEY,\n  name          text NOT NULL,\n  dept_id       integer NOT NULL REFERENCES departments(dept_id),\n  starts_on     date NOT NULL,\n  ends_on       date\n);\nCREATE TABLE assignments (\n  emp_id        integer NOT NULL REFERENCES employees(emp_id),\n  project_id    integer NOT NULL REFERENCES projects(project_id),\n  role          text NOT NULL,\n  hours_week    integer NOT NULL CHECK (hours_week BETWEEN 1 AND 40),\n  PRIMARY KEY (emp_id, project_id)\n);\nCREATE TABLE salary_history (\n  emp_id        integer NOT NULL REFERENCES employees(emp_id),\n  changed_on    date NOT NULL,\n  salary        numeric(10,2) NOT NULL,\n  PRIMARY KEY (emp_id, changed_on)\n);\n\nINSERT INTO departments VALUES (1,'Engineering',2400000),(2,'Design',600000),(3,'Sales',900000),(4,'Support',450000),(5,'Research',800000),(6,'Legal',300000);\n\nINSERT INTO employees VALUES\n  (1,'Marisol Vega',NULL,NULL,'Chief Executive','2016-02-01',250000,40000),\n  (2,'Theo Nakamura',1,1,'VP Engineering','2016-06-15',198000,25000),\n  (3,'Wanjiru Kamau',3,1,'VP Sales','2017-01-09',176000,30000),\n  (4,'Rafael Duarte',2,1,'Head of Design','2017-09-18',152000,NULL),\n  (5,'Signe Aalto',1,2,'Engineering Manager','2018-03-05',164000,12000),\n  (6,'Kwame Asante',1,2,'Engineering Manager','2018-11-12',161000,12000),\n  (7,'Lena Fischer',1,5,'Senior Engineer','2019-02-25',142000,8000),\n  (8,'Omar Farouk',1,5,'Engineer','2021-07-19',118000,NULL),\n  (9,'Ying Chen',1,5,'Engineer','2022-01-10',115000,NULL),\n  (10,'Pablo Ortega',1,6,'Senior Engineer','2019-08-05',144000,8000),\n  (11,'Hana Sato',1,6,'Engineer','2022-05-23',116000,NULL),\n  (12,'Ruth Adeyemi',1,6,'Engineer','2023-03-13',112000,NULL),\n  (13,'Gustav Berg',2,4,'Senior Designer','2019-04-01',128000,5000),\n  (14,'Ananya Rao',2,4,'Designer','2021-10-04',104000,NULL),\n  (15,'Mateo Silva',2,4,'Designer','2023-06-26',98000,NULL),\n  (16,'Chloe Martin',3,3,'Account Lead','2018-05-14',121000,15000),\n  (17,'Idris Bello',3,16,'Account Executive','2020-09-08',89000,11000),\n  (18,'Freya Olsen',3,16,'Account Executive','2021-02-15',87000,9000),\n  (19,'Sanjay Pillai',3,16,'Account Executive','2024-01-22',82000,NULL),\n  (20,'Zara Haddad',4,1,'Head of Support','2018-07-30',109000,4000),\n  (21,'Niko Laine',4,20,'Support Specialist','2020-03-02',68000,NULL),\n  (22,'Amaka Eze',4,20,'Support Specialist','2022-08-29',66000,NULL),\n  (23,'Bea Lindqvist',4,20,'Support Specialist','2024-04-08',64000,NULL),\n  (24,'Yusuf Demir',5,1,'Research Lead','2017-11-27',171000,10000),\n  (25,'Clara Weiss',5,24,'Research Scientist','2020-01-13',139000,6000),\n  (26,'Arjun Mehta',5,24,'Research Scientist','2021-09-20',134000,6000),\n  (27,'Tamar Cohen',6,1,'General Counsel','2019-06-03',182000,NULL),\n  (28,'Elio Conti',6,27,'Paralegal','2023-01-16',72000,NULL),\n  (29,'Mira Petrova',1,5,'Engineer','2025-02-03',114000,NULL),\n  (30,'Jonas Weber',NULL,1,'Chief of Staff','2024-09-09',150000,NULL);\n\nINSERT INTO projects VALUES\n  (1,'Atlas search',1,'2024-01-08',NULL),(2,'Billing rewrite',1,'2024-04-01','2025-03-28'),(3,'Mobile app 2',1,'2025-01-06',NULL),\n  (4,'Brand refresh',2,'2024-09-02','2025-02-14'),(5,'Enterprise push',3,'2025-01-13',NULL),(6,'Help centre',4,'2024-06-03',NULL),\n  (7,'Ranking study',5,'2024-03-04',NULL),(8,'Contract templates',6,'2025-04-07',NULL);\n\nINSERT INTO assignments VALUES\n  (5,1,'lead',10),(7,1,'engineer',30),(8,1,'engineer',40),(9,2,'engineer',40),(10,2,'lead',20),(11,3,'engineer',40),\n  (12,3,'engineer',40),(6,3,'lead',10),(13,4,'lead',30),(14,4,'designer',40),(15,3,'designer',20),(14,3,'designer',10),\n  (16,5,'lead',20),(17,5,'seller',40),(18,5,'seller',40),(20,6,'lead',15),(21,6,'writer',20),(22,6,'writer',20),\n  (24,7,'lead',10),(25,7,'scientist',40),(26,7,'scientist',30),(26,1,'advisor',10),(27,8,'lead',10),(28,8,'paralegal',30),(29,1,'engineer',40);\n\n-- each person's salary on the day they joined and at every yearly review since, ending at today's salary\nINSERT INTO salary_history\nSELECT e.emp_id, (e.hired_on + (y * interval '1 year'))::date,\n       round(e.salary / power(1.04, n.years - y), -2)\nFROM employees e\nCROSS JOIN LATERAL (SELECT LEAST(9, extract(year FROM age(date '2025-06-01', e.hired_on))::int) AS years) n\nCROSS JOIN LATERAL generate_series(0, n.years) AS y;\n" }, { "id": "clinic", "title": "Healthcare", "name": "Brightwater Clinic", "blurb": "Doctors, patients, appointments and the medicines prescribed at them.", "tables": ["doctors", "patients", "appointments", "medicines", "prescriptions"], "tweak": "INSERT INTO doctors VALUES (7, 'Dr. Ana Sousa', 'Neurology', 'B1');\nINSERT INTO patients VALUES (16, 'Pavel Novak', '1969-02-02', 'B+', '{penicillin}'), (17, 'Quill Baker', '2015-06-06', 'A+', '{}');\nINSERT INTO appointments VALUES (81, 16, 3, '2025-04-01 09:00', 60, 'attended'), (82, 2, 1, '2025-04-01 10:30', 15, 'no_show'), (83, 17, 5, '2025-04-02 09:00', 30, 'attended');\nINSERT INTO prescriptions VALUES (81, 3, 2, 30);\nUPDATE appointments SET status = 'cancelled' WHERE appt_id = 10;\n", "sql": "-- Brightwater Clinic: a fictional outpatient clinic. Every patient, doctor and visit here is invented for teaching;\n-- no real person's health information is used.\nCREATE TABLE doctors (\n  doctor_id     integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  specialty     text NOT NULL,\n  room          text\n);\nCREATE TABLE patients (\n  patient_id    integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  born_on       date NOT NULL,\n  blood_type    text CHECK (blood_type IN ('O+','O-','A+','A-','B+','B-','AB+','AB-')),\n  allergies     text[] NOT NULL DEFAULT '{}'\n);\nCREATE TABLE appointments (\n  appt_id       integer PRIMARY KEY,\n  patient_id    integer NOT NULL REFERENCES patients(patient_id),\n  doctor_id     integer NOT NULL REFERENCES doctors(doctor_id),\n  starts_at     timestamp NOT NULL,\n  minutes       integer NOT NULL CHECK (minutes IN (15, 30, 45, 60)),\n  status        text NOT NULL CHECK (status IN ('booked','attended','no_show','cancelled')),\n  UNIQUE (doctor_id, starts_at)\n);\nCREATE TABLE medicines (\n  medicine_id   integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  form          text NOT NULL\n);\nCREATE TABLE prescriptions (\n  appt_id       integer NOT NULL REFERENCES appointments(appt_id),\n  medicine_id   integer NOT NULL REFERENCES medicines(medicine_id),\n  daily_doses   integer NOT NULL CHECK (daily_doses BETWEEN 1 AND 4),\n  days          integer NOT NULL CHECK (days > 0),\n  PRIMARY KEY (appt_id, medicine_id)\n);\n\nINSERT INTO doctors VALUES\n  (1,'Dr. Imani Rhodes','General practice','A1'),(2,'Dr. Felix Brandt','General practice','A2'),\n  (3,'Dr. Noa Peretz','Cardiology','B4'),(4,'Dr. Samir Khoury','Dermatology','C2'),\n  (5,'Dr. Lucia Ferraro','Paediatrics','A5'),(6,'Dr. Owen Price','Physiotherapy',NULL);\n\nINSERT INTO patients VALUES\n  (1,'Adele Morrow','1958-03-11','A+','{penicillin}'),(2,'Bilal Shah','1990-07-04','O+','{}'),\n  (3,'Corin Hale','2016-12-20','B-','{peanuts}'),(4,'Dana Whitfield','1972-09-28',NULL,'{}'),\n  (5,'Emeka Obi','1985-01-15','O-','{latex,penicillin}'),(6,'Fern Ashby','2019-05-09','A-','{}'),\n  (7,'Gideon Price','1949-11-30','AB+','{}'),(8,'Hollis Grant','2001-02-17','O+','{ibuprofen}'),\n  (9,'Iris Valente','1966-06-06','B+','{}'),(10,'Jory Fenwick','2012-08-23',NULL,'{}'),\n  (11,'Keziah Moss','1994-04-01','A+','{}'),(12,'Leif Sandberg','1981-10-14','O+','{shellfish}'),\n  (13,'Maren Holt','1977-12-03','A-','{}'),(14,'Nadia Rahimi','2008-03-19','B+','{}'),\n  (15,'Otto Kranz','1953-07-27','O-','{aspirin}');\n\nINSERT INTO medicines VALUES (1,'Amoxeline','capsule'),(2,'Dermacalm','cream'),(3,'Cardiolex','tablet'),\n  (4,'Painaway','tablet'),(5,'Breathe-Easy','inhaler'),(6,'Kidsfever','syrup'),(7,'Restorin','tablet');\n\n-- 80 appointments over the first 20 weekdays of March 2025, 4 a day\nINSERT INTO appointments\nSELECT g,\n       1 + (g * 7) % 15,\n       1 + (g * 5) % 6,\n       timestamp '2025-03-03 08:00' + ((g - 1) / 4) * interval '1 day' + ((g - 1) % 4) * interval '90 minutes'\n         + (((g - 1) / 20) * 2) * interval '1 day',\n       (ARRAY[15, 30, 30, 45, 60])[1 + g % 5],\n       CASE WHEN g > 72 THEN 'booked' WHEN g % 9 = 0 THEN 'no_show' WHEN g % 14 = 0 THEN 'cancelled' ELSE 'attended' END\nFROM generate_series(1, 80) AS g;\n\nINSERT INTO prescriptions\nSELECT a.appt_id, 1 + (a.appt_id * 3 + d.k) % 7, 1 + (a.appt_id + d.k) % 3, 5 + (a.appt_id * 2 + d.k) % 26\nFROM appointments a CROSS JOIN (VALUES (0), (1)) AS d(k)\nWHERE a.status = 'attended' AND (d.k = 0 OR a.appt_id % 4 = 0) AND a.appt_id % 3 <> 1\nON CONFLICT DO NOTHING;\n" }, { "id": "warehouse", "title": "Inventory", "name": "Copperline Supply", "blurb": "Suppliers, items, stock in three warehouses and every movement in and out.", "tables": ["suppliers", "warehouses", "items", "stock", "movements"], "tweak": "UPDATE stock SET on_hand = on_hand + 12 WHERE (warehouse_id + length(sku)) % 2 = 0;\nUPDATE items SET unit_cost = unit_cost + 1.10 WHERE supplier_id = 2;\nINSERT INTO suppliers VALUES (6, 'Tidewater Glass', 'Portugal', 7);\nINSERT INTO items VALUES ('KT-404', 'Spirit level', 1, 16.50, 0.80, 30);\nINSERT INTO stock VALUES (1, 'KT-404', 25, 5), (3, 'KT-404', 4, 0);\nINSERT INTO movements SELECT max(movement_id) + 1, 1, 'KT-404', 25, 'received', '2025-06-10 08:00' FROM movements;\nINSERT INTO movements SELECT max(movement_id) + 1, 2, 'MF-022', -9, 'damaged', '2025-06-11 15:00' FROM movements;\nINSERT INTO movements SELECT (SELECT max(movement_id) FROM movements) + g, 1, 'ST-530', -1, 'picked', timestamp '2025-06-12 23:05' + g * interval '1 day' FROM generate_series(1, 6) g;\nUPDATE stock SET on_hand = on_hand + 5 WHERE sku = 'BP-701';\n", "sql": "-- Copperline Supply: a fictional distributor with three warehouses. Every name and number here is invented for teaching.\nCREATE TABLE suppliers (\n  supplier_id   integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  country       text NOT NULL,\n  lead_days     integer NOT NULL\n);\nCREATE TABLE warehouses (\n  warehouse_id  integer PRIMARY KEY,\n  code          char(3) NOT NULL UNIQUE,\n  city          text NOT NULL,\n  capacity      integer NOT NULL\n);\nCREATE TABLE items (\n  sku           text PRIMARY KEY,\n  name          text NOT NULL,\n  supplier_id   integer NOT NULL REFERENCES suppliers(supplier_id),\n  unit_cost     numeric(8,2) NOT NULL,\n  weight_kg     numeric(6,2) NOT NULL,\n  reorder_at    integer NOT NULL\n);\nCREATE TABLE stock (\n  warehouse_id  integer NOT NULL REFERENCES warehouses(warehouse_id),\n  sku           text NOT NULL REFERENCES items(sku),\n  on_hand       integer NOT NULL CHECK (on_hand >= 0),\n  reserved      integer NOT NULL DEFAULT 0 CHECK (reserved >= 0),\n  PRIMARY KEY (warehouse_id, sku),\n  CHECK (reserved <= on_hand)\n);\nCREATE TABLE movements (\n  movement_id   integer PRIMARY KEY,\n  warehouse_id  integer NOT NULL REFERENCES warehouses(warehouse_id),\n  sku           text NOT NULL REFERENCES items(sku),\n  change        integer NOT NULL CHECK (change <> 0),\n  reason        text NOT NULL CHECK (reason IN ('received','picked','damaged','counted','moved')),\n  moved_at      timestamp NOT NULL\n);\n\nINSERT INTO suppliers VALUES (1,'Kestrel Tools','Germany',12),(2,'Mapleforge','Canada',9),(3,'Saffron Textiles','India',21),\n  (4,'Bluefin Plastics','Vietnam',28),(5,'Granite & Co','Italy',15);\nINSERT INTO warehouses VALUES (1,'HRB','Harbourton',12000),(2,'FLB','Fellbridge',8000),(3,'WYN','Wynmere',5000);\n\nINSERT INTO items VALUES\n  ('KT-100','Socket set',1,31.20,2.40,40),('KT-205','Torque wrench',1,58.00,1.90,15),('KT-310','Drill bits (20)',1,12.40,0.60,60),\n  ('MF-010','Maple cutting board',2,14.10,1.20,50),('MF-022','Oak shelf',2,27.75,4.80,20),('MF-031','Birch crate',2,9.30,2.10,80),\n  ('ST-501','Cotton apron',3,6.20,0.30,100),('ST-517','Wool throw',3,22.60,1.10,30),('ST-530','Canvas tote',3,3.90,0.20,150),\n  ('BP-701','Storage bin 30L',4,4.75,0.90,120),('BP-715','Watering can',4,5.10,0.70,90),('BP-722','Crate lid',4,1.20,0.20,200),\n  ('GC-901','Marble coaster (4)',5,11.80,1.40,40),('GC-918','Stone mortar',5,19.90,3.30,25);\n\nINSERT INTO stock\nSELECT w.warehouse_id, i.sku,\n       (length(i.sku) * 37 + w.warehouse_id * 53 + ascii(substr(i.sku, 4, 1)) * 7) % 260,\n       0\nFROM warehouses w CROSS JOIN items i\nWHERE (w.warehouse_id + ascii(substr(i.sku, 6, 1))) % 4 <> 0;\nUPDATE stock SET reserved = on_hand / 5 WHERE on_hand > 0 AND (warehouse_id + on_hand) % 3 = 0;\n\nINSERT INTO movements\nSELECT g, s.warehouse_id, s.sku,\n       CASE WHEN g % 5 = 0 THEN 40 + g % 30 WHEN g % 17 = 0 THEN -(1 + g % 3) ELSE -(1 + (g * 7) % 12) END,\n       CASE WHEN g % 5 = 0 THEN 'received' WHEN g % 17 = 0 THEN 'damaged' WHEN g % 23 = 0 THEN 'counted' ELSE 'picked' END,\n       timestamp '2025-04-01 07:00' + g * interval '3 hours 20 minutes'\nFROM generate_series(1, 150) AS g\nJOIN LATERAL (SELECT warehouse_id, sku FROM stock ORDER BY warehouse_id, sku OFFSET (g * 7) % (SELECT count(*) FROM stock) LIMIT 1) s ON true;\n" }, { "id": "social", "title": "Social media", "name": "Murmur", "blurb": "Users, who follows whom, posts and replies, likes and tags.", "tables": ["users", "follows", "posts", "likes", "tags"], "tweak": "INSERT INTO users VALUES (13, '@tallship', 'Mateo Silva', '2025-01-15 09:00', true);\nINSERT INTO follows VALUES (13, 1, '2025-01-16 10:00'), (2, 13, '2025-01-20 12:00'), (1, 13, '2025-01-21 08:00'), (13, 6, '2025-01-22 09:00'), (13, 7, '2025-01-22 09:05');\nINSERT INTO posts VALUES (65, 13, 'Lighthouse walk at dawn.', '2025-02-21 06:30', NULL), (66, 4, 'Second loaf, better crumb.', '2025-02-22 09:15', 2);\nINSERT INTO likes VALUES (1, 65, '2025-02-21 07:00'), (5, 65, '2025-02-21 08:00'), (13, 2, '2025-02-22 10:00');\nINSERT INTO likes SELECT u, 65, '2025-02-21 09:00' FROM generate_series(2, 12) u WHERE u <> 5 ON CONFLICT DO NOTHING;\nINSERT INTO tags VALUES (65, 'outdoors'), (65, 'weekend');\nDELETE FROM likes WHERE post_id = 9;\n", "sql": "-- Murmur: a fictional small social network. Every user and post here is invented for teaching.\nCREATE TABLE users (\n  user_id       integer PRIMARY KEY,\n  handle        text NOT NULL UNIQUE,\n  display_name  text NOT NULL,\n  joined_at     timestamp NOT NULL,\n  verified      boolean NOT NULL DEFAULT false\n);\nCREATE TABLE follows (\n  follower_id   integer NOT NULL REFERENCES users(user_id),\n  followee_id   integer NOT NULL REFERENCES users(user_id),\n  since         timestamp NOT NULL,\n  PRIMARY KEY (follower_id, followee_id),\n  CHECK (follower_id <> followee_id)\n);\nCREATE TABLE posts (\n  post_id       integer PRIMARY KEY,\n  author_id     integer NOT NULL REFERENCES users(user_id),\n  body          text NOT NULL,\n  posted_at     timestamp NOT NULL,\n  reply_to      integer REFERENCES posts(post_id)\n);\nCREATE TABLE likes (\n  user_id       integer NOT NULL REFERENCES users(user_id),\n  post_id       integer NOT NULL REFERENCES posts(post_id),\n  liked_at      timestamp NOT NULL,\n  PRIMARY KEY (user_id, post_id)\n);\nCREATE TABLE tags (\n  post_id       integer NOT NULL REFERENCES posts(post_id),\n  tag           text NOT NULL,\n  PRIMARY KEY (post_id, tag)\n);\n\nINSERT INTO users VALUES\n  (1,'@kiteflyer','Ama Boateng','2024-01-02 10:00',true),(2,'@quietfox','Ben Kühn','2024-01-05 18:20',false),\n  (3,'@tidepool','Carmen Ruiz','2024-01-19 07:45',true),(4,'@rootcellar','Dag Eriksen','2024-02-11 21:10',false),\n  (5,'@lanternfish','Eun-ji Song','2024-03-03 12:00',false),(6,'@papercrane','Fatima Zahra','2024-03-22 09:30',true),\n  (7,'@slowbrew','Gus Hartley','2024-04-14 16:05',false),(8,'@northstar','Hedda Lund','2024-05-01 08:15',false),\n  (9,'@mossgarden','Ivo Petrov','2024-06-09 19:40',false),(10,'@saltmarsh','Jia Hui Tan','2024-07-27 11:25',true),\n  (11,'@inkwell','Kofi Mensah','2024-09-13 14:50',false),(12,'@glasshouse','Lucie Moreau','2024-11-30 20:00',false);\n\nINSERT INTO follows\nSELECT a.user_id, b.user_id, greatest(a.joined_at, b.joined_at) + ((a.user_id * b.user_id) % 40) * interval '1 day'\nFROM users a JOIN users b ON a.user_id <> b.user_id\nWHERE (a.user_id * 3 + b.user_id * 5) % 7 < 3 OR b.user_id IN (1, 3);\n\nINSERT INTO posts\nSELECT g,\n       1 + (g * 5) % 12,\n       (ARRAY['First frost on the allotment this morning.','Tried a new bread recipe; the crust cracked beautifully.',\n              'Anyone else counting birds this weekend?','Finished the long trail, legs are jelly.',\n              'Small win: fixed the squeaky gate.','Reading by lantern light tonight.',\n              'The tide came in faster than the chart said.','New sketchbook, first page is always the hardest.'])[1 + g % 8],\n       timestamp '2025-02-01 08:00' + g * interval '7 hours 13 minutes',\n       CASE WHEN g > 10 AND g % 4 = 0 THEN g - 1 - (g % 7) END\nFROM generate_series(1, 64) AS g;\n\nINSERT INTO likes\nSELECT u.user_id, p.post_id, p.posted_at + ((u.user_id * 13 + p.post_id) % 50) * interval '10 minutes'\nFROM users u JOIN posts p ON u.user_id <> p.author_id\nWHERE (u.user_id * 7 + p.post_id * 3) % 5 = 0 OR (p.post_id % 9 = 0 AND u.user_id % 2 = 0);\n\nINSERT INTO tags\nSELECT post_id, t FROM posts\nCROSS JOIN LATERAL (VALUES (CASE WHEN post_id % 8 IN (0, 6) THEN 'outdoors' WHEN post_id % 8 IN (1, 4) THEN 'home' ELSE 'life' END),\n                           (CASE WHEN post_id % 3 = 0 THEN 'weekend' END)) AS v(t)\nWHERE t IS NOT NULL;\n" }];

// src/js/gen/sql.SQL_LEVELS.js
var SQL_LEVELS = [{ "n": 1, "title": "Foundations", "blurb": "What a database is and how tables hold data, then reading rows, keys and constraints, and changing rows.", "concepts": ["what-is-a-database", "tables-rows-columns", "select", "where", "order-by", "limit-offset", "distinct", "null-handling", "data-types", "primary-keys", "unique-constraints", "composite-keys", "foreign-keys", "relationships", "schemas", "insert", "update", "delete", "relational-architecture"] }, { "n": 2, "title": "Intermediate SQL", "blurb": "Summarise, combine and rank rows: grouping, every kind of join, subqueries, CTEs and window functions.", "concepts": ["aggregates", "group-by", "having", "inner-join", "left-join", "right-join", "full-outer-join", "cross-join", "self-join", "subqueries", "correlated-subqueries", "union", "exists-in", "case", "cte", "recursive-cte", "window-functions", "row-number", "rank-dense-rank", "lead-lag", "running-totals"] }, { "n": 3, "title": "Database Engineering", "blurb": "Design tables that stay correct, then look underneath: pages on disk, indexes, plans and the optimizer.", "concepts": ["normalization", "denormalization", "functional-dependencies", "pages-and-storage", "btree-indexes", "hash-indexes", "composite-indexes", "covering-indexes", "index-selectivity", "full-table-scan", "index-scan", "execution-plans", "query-optimizer", "nested-loop-join", "hash-join", "merge-join", "explain-analyze", "query-performance"] }, { "n": 4, "title": "Advanced Database Architecture", "blurb": "Keep data safe when many people write at once, and keep it running across many machines.", "concepts": ["acid", "transactions", "commit-rollback", "isolation-levels", "dirty-reads", "non-repeatable-reads", "phantom-reads", "optimistic-locking", "pessimistic-locking", "deadlocks", "mvcc", "write-ahead-logging", "connection-pooling", "read-replicas", "replication", "partitioning", "sharding", "failover", "backup-recovery", "migrations"] }];

// src/js/gen/sql.SQL_RUN_AT.js
var SQL_RUN_AT = { "what-is-a-database": 0, "tables-rows-columns": 0, "select": 0, "where": 1, "order-by": 1, "limit-offset": 1, "distinct": 1, "null-handling": 1, "data-types": 1, "primary-keys": 1, "unique-constraints": 1, "composite-keys": 1, "foreign-keys": 1, "relationships": 1, "schemas": 1, "insert": 1, "update": 1, "delete": 1, "relational-architecture": 1, "aggregates": 2, "group-by": 2, "having": 2, "inner-join": 2, "left-join": 2, "right-join": 2, "full-outer-join": 2, "cross-join": 2, "self-join": 2, "subqueries": 2, "correlated-subqueries": 2, "union": 2, "exists-in": 2, "case": 2, "cte": 2, "recursive-cte": 2, "window-functions": 2, "row-number": 2, "rank-dense-rank": 2, "lead-lag": 2, "running-totals": 2, "normalization": 3, "denormalization": 3, "functional-dependencies": 3, "pages-and-storage": 3, "btree-indexes": 3, "hash-indexes": 3, "composite-indexes": 3, "covering-indexes": 3, "index-selectivity": 3, "full-table-scan": 3, "index-scan": 3, "execution-plans": 3, "query-optimizer": 3, "nested-loop-join": 3, "hash-join": 3, "merge-join": 3, "explain-analyze": 3, "query-performance": 3, "acid": 4, "transactions": 4, "commit-rollback": 4, "isolation-levels": 4, "dirty-reads": 4, "non-repeatable-reads": 4, "phantom-reads": 4, "optimistic-locking": 4, "pessimistic-locking": 4, "deadlocks": 4, "mvcc": 4, "write-ahead-logging": 4, "connection-pooling": 4, "read-replicas": 4, "replication": 4, "partitioning": 4, "sharding": 4, "failover": 4, "backup-recovery": 4, "migrations": 4 };

// src/js/45-sql-sims.js
import { esc as esc6, lrOn } from "lr-shell";
import { sqInline as sqInline4 } from "lr-shell";

// src/js/41-sql-db.js
import { lrBytes, lrImport } from "lr-shell";

// src/js/43-sql-play.js
import { $ as $4, esc as esc5, store as store5 } from "lr-shell";
import { routeSync as routeSync3 } from "lr-shell";

// src/js/42-sql-page.js
import { $ as $3, esc as esc4, lrRing, store as store4 } from "lr-shell";
import { PAGES, mode, setMode } from "lr-shell";
import { lrAreaBack, lrTrack } from "lr-shell";
import { routeSync as routeSync2 } from "lr-shell";

// src/js/44-sql-learn.js
import { $, esc, lrMark, store } from "lr-shell";
import { lrFitOn, lrSteps } from "lr-shell";
import { lrHas, lrNeed, lrWith } from "lr-shell";
import { sqInline } from "lr-shell";
var SQL_RUNS = {};
function lrSqlRuns(R) {
  Object.assign(SQL_RUNS, R);
}
function sqRecorded(C) {
  const n = SQL_RUN_AT[C.id];
  if (n == null || window.LR_SQL_LIVE) return Promise.resolve(null);
  return lrNeed("sql-r" + n).then(() => SQL_RUNS[C.id] || null, (e) => {
    console.warn("The recorded run could not be fetched, so the lesson runs live:", e && e.message);
    return null;
  });
}
var SQ_GUIDE = [["takeaways", "Takeaways"], ["test", "Test yourself"], ["try", "Try it"]];
var sqx = { player: null, ch: "takeaways", focus: false };
function sqlLessonStop() {
  if (sqx.player) {
    sqx.player.kill();
    sqx.player = null;
  }
}
function sqlRenderLesson() {
  const C0 = SQL_CONCEPTS[sq.id], n = SQL_RUN_AT[C0.id];
  const need = [C0._b, n != null && !window.LR_SQL_LIVE && !store.get("lr.sql.q." + C0.id) ? "sql-r" + n : null].filter((b) => b && !lrHas(b));
  if (need.length)
    return lrWith(need, () => {
      if (sq.tab === "learn" && sq.id === C0.id) sqlRenderLesson();
    });
  const C = C0, lv = sqLevelOf(C.id), k = SQL_ORDER.indexOf(C.id), box = $("#sql");
  sqSave(C.id, () => {
  });
  lrMark("sql", C.id);
  box.innerHTML = `<div class="ds-lesson sq-lesson${sqx.focus ? " focus" : ""}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="sq-back">${DS_ICON.back}All SQL lessons</button><span class="lr-crumb">Level ${lv.n} · ${esc(lv.title)}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="sq-pl" ${k > 0 ? "" : "disabled"}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="sq-nl" ${k < SQL_ORDER.length - 1 ? "" : "disabled"}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="sq-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc(lv.title)} · <span class="sq-eng ${C.engine === "model" ? "model" : ""}">${C.engine === "model" ? "Teaching model" : "Runs on real PostgreSQL"}</span></p><h1>${esc(C.title)}</h1></header>
        <div class="ds-basics">
          <section><h2>What is it?</h2><p>${sqInline(C.what)}</p></section>
          <section><h2>Why do we need it?</h2><p>${sqInline(C.need)}</p></section>
          <section><h2>A real-world example</h2><p>${sqInline(C.analogy)}</p></section>
          <section><h2>How it works</h2><ol class="ds-how">${C.how.map((h) => `<li><span>${sqInline(h)}</span></li>`).join("")}</ol></section>
        </div>
        <section class="ds-now" id="sq-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="sq-chbody" role="tabpanel"></div></div>
      </div>
      <main class="ds-centre" id="sq-main" aria-label="Live simulation"><div class="ds-ctop"><div></div><button type="button" class="ds-tb ds-unfocus" id="sq-unfocus" ${sqx.focus ? "" : "hidden"}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="sq-player"></div></main>
    </div></div>`;
  const on = (s, f) => {
    const b = box.querySelector(s);
    if (b) b.onclick = f;
  };
  on("#sq-back", () => sqGo("learn"));
  on("#sq-pl", () => sqOpen(SQL_ORDER[k - 1]));
  on("#sq-nl", () => sqOpen(SQL_ORDER[k + 1]));
  on("#sq-unfocus", () => sqFocus(false));
  sqGuide(C);
  sqx.player = sqPlayer($("#sq-player"), C);
  kitGuessGate(sqx.player, $("#sq-player"), (P) => P.run.steps.length > 2 ? kitQuizGuess(C.quiz, Math.max(1, Math.floor((P.run.steps.length - 1) / 2))) : null);
}
function sqFocus(on) {
  sqx.focus = on;
  const l = $("#sql .ds-lesson");
  if (l) l.classList.toggle("focus", on);
  const u = $("#sq-unfocus");
  if (u) u.hidden = !on;
  const b = $('#sq-player [data-a="focus"]');
  if (b) b.setAttribute("aria-pressed", on);
}
function sqGuide(C) {
  const box = $("#sql"), tabs = box.querySelector(".ds-gtabs"), body = box.querySelector("#sq-chbody");
  const parts = SQ_GUIDE.filter(([c]) => c !== "test" || C.quiz && C.quiz.length);
  if (!parts.some((p) => p[0] === sqx.ch)) sqx.ch = "takeaways";
  tabs.innerHTML = parts.map(([c, t]) => `<button type="button" role="tab" id="sq-gt-${c}" class="ds-gtab" data-ch="${c}" aria-selected="${c === sqx.ch}" aria-controls="sq-chbody" tabindex="${c === sqx.ch ? 0 : -1}">${t}</button>`).join("");
  body.setAttribute("aria-labelledby", "sq-gt-" + sqx.ch);
  if (sqx.ch === "takeaways") body.innerHTML = `<ul class="sq-take">${C.takeaways.map((t) => `<li>${sqInline(t)}</li>`).join("")}</ul>${C.mistake ? `<div class="sq-mis"><b>A common mistake</b><p>${sqInline(C.mistake)}</p></div>` : ""}`;
  else if (sqx.ch === "test") sqQuiz(C, body);
  else body.innerHTML = `<p class="sq-try">${sqInline(C.try_say || "Open this lesson's SQL in the Playground, on a full practice database, and change it.")}</p>
    <pre class="sq-try-sql">${esc(C.play || sqx.player && sqx.player.sql || "")}</pre><button type="button" class="btn-ink sm" id="sq-try">Open in the Playground ${DS_ICON.next}</button>
    <p class="sq-muted">The Playground runs on the <b>${esc(SQL_DATASETS.find((d) => d.id === (C.play_ds || "shop")).title.toLowerCase())}</b> practice database.</p>`;
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i) => {
    t.onclick = () => {
      sqx.ch = t.dataset.ch;
      sqGuide(C);
      box.querySelector("#sq-gt-" + sqx.ch).focus();
    };
    t.onkeydown = (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = T[(i + d + T.length) % T.length];
      sqx.ch = n.dataset.ch;
      sqGuide(C);
      box.querySelector("#sq-gt-" + sqx.ch).focus();
    };
  });
  const tr = body.querySelector("#sq-try");
  if (tr) tr.onclick = () => {
    const ds = C.play_ds || "shop";
    sq.ds = ds;
    store.set("lr.sql.ds", ds);
    store.set("lr.sql.ed." + ds, C.play || sqx.player.sql);
    sqGo("play");
  };
}
function sqQuiz(C, el) {
  const saved = sqP(C.id).quiz || {};
  el.innerHTML = `<ol class="sq-quiz">${C.quiz.map((q, i) => `<li><p>${sqInline(q.q)}</p><div class="sq-qo" role="group">${q.opts.map((o, j) => `<button type="button" class="sq-qb${saved[i] != null ? j === q.a ? " ok" : j === saved[i] ? " no" : "" : ""}" data-q="${i}" data-o="${j}" ${saved[i] != null ? "disabled" : ""}>${sqInline(o)}</button>`).join("")}</div>
    <p class="sq-qwhy" ${saved[i] != null ? "" : "hidden"}>${saved[i] === q.a ? "<b>Right.</b> " : saved[i] != null ? "<b>Not quite.</b> " : ""}${sqInline(q.why)}</p></li>`).join("")}</ol>`;
  el.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
    const i = +b.dataset.q, j = +b.dataset.o;
    sqSave(C.id, (p) => {
      p.quiz = p.quiz || {};
      p.quiz[i] = j;
    });
    sqQuiz(C, el);
  });
}
function sqTbl(t) {
  const cols = t.cols.length;
  return `<div class="sq-t ${t.cls || ""}" ${t.fx ? `data-fx="${esc(t.fx)}"` : ""}><p class="sq-t-h"><span>${esc(t.name)}</span>${t.cap ? `<small>${esc(t.cap)}</small>` : ""}</p>
    <div class="sq-t-g" style="--n:${cols}" role="table" aria-label="${esc(t.name)}">
      <div class="sq-t-r hd" role="row">${t.cols.map((c) => `<span role="columnheader">${t.keys && t.keys[c] ? `<i class="sq-k ${t.keys[c]}">${t.keys[c].toUpperCase()}</i>` : ""}${esc(c)}</span>`).join("")}</div>
      ${t.rows.length ? t.rows.map((r) => `<div class="sq-t-r ${r.cls || ""}" role="row" data-k="${esc(r.k)}">${r.v.map((v, i) => {
    const s = sqlFmt(v);
    return `<span role="cell" class="${s === null ? "null" : ""} ${r.cc && r.cc[i] || ""}">${s === null ? "NULL" : esc(s)}</span>`;
  }).join("")}${r.tag ? `<em class="sq-tag ${r.tagc || ""}">${esc(r.tag)}</em>` : ""}</div>`).join("") : `<div class="sq-t-r none"><span>${esc(t.empty || "no rows")}</span></div>`}
    </div></div>`;
}
var sqArrow = (label) => `<div class="sq-arw" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg>${label ? `<span>${esc(label)}</span>` : ""}</div>`;
function sqStage(items, o = {}) {
  return `<div class="sq-stage ${o.cls || ""}">${o.top || ""}<div class="sq-row">${items.join("")}</div>${o.under || ""}</div>`;
}
function sqStmtCard(sql, st) {
  return `<div class="sq-stc ${st ? st.kind : ""}" data-k="stmt"><pre>${esc(sql)}</pre>${st ? `<p class="sq-stc-r">${st.kind === "bad" ? "<b>Rejected</b> " : st.kind === "ok" ? "<b>Done</b> " : ""}${esc(st.msg)}</p>` : ""}</div>`;
}
var SQ_ORDER = [["from", "FROM"], ["where", "WHERE"], ["group", "GROUP BY"], ["having", "HAVING"], ["select", "SELECT"], ["distinct", "DISTINCT"], ["order", "ORDER BY"], ["limit", "LIMIT"]];
function sqPlayer(host, C) {
  const P = { C, sql: store.get("lr.sql.q." + C.id) || C.sql, run: null, i: 0, play: false, timer: 0, alive: true, busy: false, err: "", recorded: false };
  const canRecord = () => SQL_RUN_AT[C.id] != null && !window.LR_SQL_LIVE;
  const q = (s) => host.querySelector(s);
  P.stop = () => {
    clearTimeout(P.timer);
    P.play = false;
  };
  P.kill = () => {
    P.stop();
    P.alive = false;
  };
  P.shell = () => {
    const model = C.engine === "model";
    host.innerHTML = `<div class="ds-ws sq-ws${dsCodeHidden() ? " noside" : ""}">
      <section class="ds-stage" aria-label="${esc(C.title)} simulation">
        <div class="ds-stage-top"><span class="sq-badge ${model ? "model" : ""}"></span><span class="spacer"></span>
          <button type="button" class="ds-tb" data-a="edit" aria-expanded="false">${DS_ICON.edit}<span>Your SQL</span></button>
          <button type="button" class="ds-tb" data-a="focus" aria-pressed="${sqx.focus}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>
          <button type="button" class="ds-tb" data-a="code" aria-pressed="${!dsCodeHidden()}" title="Show or hide the SQL panel (C)">${DS_ICON.code}<span>SQL</span></button>
          <button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button></div>
        <form class="sq-form" hidden><label><span>${esc(C.edit_say || "Change the SQL, then run it. The simulation is built again from what PostgreSQL does.")}</span><textarea class="sq-ed sm" spellcheck="false" autocomplete="off" autocapitalize="off" rows="${Math.min(12, P.sql.split("\n").length + 1)}">${esc(P.sql)}</textarea></label>
          <div class="al-fbtn"><button type="submit" class="btn-ink sm">Run</button><button type="button" class="btn sm" data-a="example">Back to the lesson's SQL</button></div></form>
        <p class="al-err ds-err" role="alert" hidden></p>
        <div class="al-canvas ds-canvas sq-canvas"><p class="sq-boot"><i class="sq-spin" aria-hidden="true"></i>${model ? "Preparing the model…" : P.sql === C.sql && canRecord() ? "Loading the lesson…" : "Starting PostgreSQL in your browser…"}</p></div>
        <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-why" hidden></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      <aside class="ds-side" aria-label="SQL and what the database did">
        <section class="al-panel ds-codep" aria-label="SQL"><div class="ds-ltabs"><span class="sq-pt-h">The SQL</span><span class="spacer"></span><button type="button" class="ds-x" data-a="code" aria-label="Hide the SQL panel" title="Hide the SQL panel (C)">${DS_ICON.close}</button></div><pre class="al-code ds-code sq-code"></pre></section>
        <section class="al-panel" aria-label="What the database did"><div class="al-ph"><span id="sq-sideh">What the database did</span></div><dl class="ds-ctr sq-ctr"></dl><div class="sq-side-x"></div></section>
      </aside></div>`;
    P.badge();
    sqObserve(q(".sq-canvas"));
    host.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => P.act(b.dataset.a));
    P.bar = lrSteps(q(".ds-ctl"), {
      restart: () => P.act("first"),
      back: () => P.act("back"),
      next: () => P.act("fwd"),
      play: () => P.act("play"),
      jump: (k) => {
        if (!P.run) return;
        P.stop();
        P.go(k - 1);
      },
      name: (k) => {
        const st = P.run && P.run.steps[k - 1];
        return st && st.label || "";
      }
    });
    q(".sq-form").onsubmit = (e) => {
      e.preventDefault();
      P.load(q(".sq-form textarea").value, true);
    };
    q(".sq-form textarea").addEventListener("input", () => P.warm(true));
    q(".sq-form textarea").onkeydown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        P.load(e.target.value, true);
      }
    };
  };
  P.badge = () => {
    const b = q(".sq-badge");
    if (!b) return;
    const model = C.engine === "model";
    b.classList.toggle("rec", P.recorded);
    b.title = P.recorded ? model ? "Recorded from this lesson's teaching model of two sessions on PostgreSQL in the browser. Change the SQL and press Run to run it yourself." : "Every row, error and number here was recorded from PostgreSQL running in a browser. Change the SQL and press Run to run it live in yours." : model ? "PostgreSQL in the browser has one connection, so this lesson uses a teaching model of two sessions. Its rules follow PostgreSQL's documented behaviour." : "Every row, error and number on this stage came back from PostgreSQL running in your browser";
    b.innerHTML = model ? P.recorded ? "Teaching model · recorded run" : "Teaching model" : P.recorded ? "<i></i>Recorded on real PostgreSQL" : "<i></i>Real PostgreSQL";
  };
  P.warm = (start) => {
    (start ? sqlLabDb() : sqlLib()).catch((e) => console.warn("The database engine could not be prepared yet:", e && e.message));
  };
  P.load = async (sql, user) => {
    if (P.busy) return;
    P.busy = true;
    P.stop();
    const err = q(".ds-err");
    err.hidden = true;
    try {
      const rec = !user && sql === C.sql && canRecord() ? await sqRecorded(C) : null;
      const run = rec || await SQL_SIMS[C.sim].build(C, sql);
      if (!P.alive) return;
      P.run = run;
      P.sql = sql;
      P.i = 0;
      P.recorded = !!rec;
      P.badge();
      P.fit();
      if (user) {
        if (sql === C.sql) store.set("lr.sql.q." + C.id, "");
        else store.set("lr.sql.q." + C.id, sql);
      }
      P.code();
      P.counters();
      P.go(0);
      if (user) {
        P.started = true;
        P.start();
      }
    } catch (e) {
      if (!P.alive) return;
      err.textContent = e && e.message || String(e);
      err.hidden = false;
      if (!P.run) {
        q(".sq-canvas").innerHTML = `<p class="sq-boot bad">${esc(e && e.message || e)}</p>`;
        if (!user && sql !== C.sql) {
          store.set("lr.sql.q." + C.id, "");
          P.busy = false;
          return P.load(C.sql);
        }
      }
    } finally {
      P.busy = false;
    }
  };
  P.fit = () => {
    const cv = q(".sq-canvas");
    if (!cv || !P.run || !cv.clientWidth) return;
    if (lrFitOn(cv)) {
      cv.style.minHeight = "";
      P.fitW = cv.clientWidth;
      return;
    }
    const probe = document.createElement("div");
    probe.className = cv.className;
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;min-height:0;width:${cv.clientWidth}px`;
    cv.parentNode.appendChild(probe);
    let h = 0;
    P.run.steps.forEach((st) => {
      probe.innerHTML = st.view;
      h = Math.max(h, probe.offsetHeight);
    });
    probe.remove();
    cv.style.minHeight = Math.ceil(h) + "px";
    P.fitW = cv.clientWidth;
  };
  P.code = () => {
    q(".sq-code").innerHTML = P.sql.split("\n").map((t, j) => `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${sqHl(t) || " "}</span></div>`).join("");
  };
  P.counters = () => {
    const head = $("#sq-sideh");
    if (head) head.textContent = P.run.sideTitle || "What the database did";
    q(".sq-ctr").innerHTML = P.run.counters.map(([k, t]) => `<div data-ck="${k}"><dt>${esc(t)}</dt><dd class="tnum" data-c="${k}">0</dd></div>`).join("");
  };
  P.go = (i) => {
    if (!P.alive || !P.run) return;
    const S = P.run.steps;
    P.i = Math.max(0, Math.min(S.length - 1, i));
    {
      const cv = q(".sq-canvas");
      if (cv && cv.clientWidth && cv.clientWidth !== P.fitW) P.fit();
    }
    const st = S[P.i], prev = S[P.i - 1], last = P.i === S.length - 1;
    dbMorph(q(".sq-canvas"), st.view);
    q(".ds-what").innerHTML = st.note;
    const wy = q(".ds-why");
    wy.hidden = !st.why;
    wy.innerHTML = st.why ? `<span><b>Why</b> ${sqInline(st.why)}</span>` : "";
    q(".sq-code").querySelectorAll(".ln").forEach((l) => l.classList.toggle("active", (st.lines || []).includes(+l.dataset.ln)));
    host.querySelectorAll("[data-c]").forEach((d) => {
      const k = d.dataset.c, v = st.c && st.c[k] != null ? st.c[k] : 0, was = prev && prev.c ? prev.c[k] || 0 : 0, before = d.textContent;
      d.textContent = typeof v === "number" ? v.toLocaleString("en-US") : v;
      const row = d.closest("[data-ck]");
      if (row) row.classList.toggle("chg", v !== was);
      if (before !== d.textContent && before !== "" && !dsReduce()) d.animate([{ transform: "translateY(-5px)", color: "var(--ref)" }, { transform: "none" }], { duration: 340, easing: DS_EASE });
    });
    q(".sq-side-x").innerHTML = st.side || P.run.side || "";
    const now = $("#sq-now");
    if (now) now.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${S.length}</span></p><p class="ds-now-w">${st.note}</p>`;
    if (last && !sqDone(C.id)) sqSave(C.id, (p) => {
      p.watched = 1;
    });
    P.sync();
  };
  P.sync = () => {
    if (!P.bar || !P.run) return;
    const S = P.run.steps, st = S[P.i];
    P.bar.sync({ k: P.i + 1, n: S.length, playing: P.play, title: st && st.label ? `<code>${esc(st.label.length > 48 ? st.label.slice(0, 46) + "…" : st.label)}</code>` : "" });
  };
  P.start = () => {
    if (!P.run) return;
    if (P.i >= P.run.steps.length - 1) P.go(0);
    P.play = true;
    P.sync();
    const dwell = () => Math.max(1300, Math.min(3200, 900 + String(P.run.steps[P.i].note || "").replace(/<[^>]+>/g, "").length * 22));
    const tick = () => {
      if (!P.play || !P.alive || !host.isConnected) return;
      if (P.i >= P.run.steps.length - 1) {
        P.stop();
        P.sync();
        return;
      }
      P.go(P.i + 1);
      P.timer = setTimeout(tick, dwell());
    };
    P.timer = setTimeout(tick, dwell());
  };
  P.act = (a) => {
    if (!P.run && !["edit", "code", "focus", "full", "example"].includes(a)) return;
    if (a === "first") {
      P.stop();
      P.go(0);
    } else if (a === "back") {
      P.stop();
      P.go(P.i - 1);
    } else if (a === "fwd") {
      P.stop();
      P.go(P.i + 1);
    } else if (a === "next") {
      P.stop();
      P.go(P.i >= P.run.steps.length - 1 ? 0 : P.i + 1);
    } else if (a === "last") {
      P.stop();
      P.go(P.run.steps.length - 1);
    } else if (a === "restart") {
      P.stop();
      P.go(0);
      P.start();
    } else if (a === "play") {
      if (P.play) {
        P.stop();
        P.sync();
      } else P.start();
    } else if (a === "edit") {
      const f = q(".sq-form"), b = q('[data-a="edit"]');
      f.hidden = !f.hidden;
      b.setAttribute("aria-expanded", !f.hidden);
      if (!f.hidden) {
        f.querySelector("textarea").focus();
        P.warm(false);
      }
    } else if (a === "example") {
      q(".sq-form textarea").value = C.sql;
      P.load(C.sql, true);
    } else if (a === "focus") sqFocus(!sqx.focus);
    else if (a === "code") {
      const hide = !dsCodeHidden();
      store.set("lr.dsa.code", hide ? "hide" : "show");
      q(".ds-ws").classList.toggle("noside", hide);
      q('.ds-stage-top [data-a="code"]').setAttribute("aria-pressed", !hide);
      if (P.run) P.go(P.i);
    } else if (a === "full") {
      const el = q(".ds-stage");
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch((e) => console.warn("Full screen was refused:", e && e.message));
    }
  };
  host.onkeydown = (e) => {
    if (e.target.closest("textarea, input")) return;
    const k = { ArrowRight: "fwd", ArrowLeft: "back", Home: "first", End: "last", " ": "play", f: "focus", F: "focus", c: "code", C: "code" }[e.key];
    if (k) {
      e.preventDefault();
      P.act(k);
    }
  };
  host.tabIndex = -1;
  P.shell();
  P.load(P.sql);
  return P;
}
var SQ_KW = /\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|AS|ON|JOIN|LEFT|RIGHT|FULL|OUTER|INNER|CROSS|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|PRIMARY|KEY|REFERENCES|FOREIGN|UNIQUE|CHECK|DEFAULT|CONSTRAINT|INDEX|DROP|ALTER|ADD|COLUMN|BEGIN|COMMIT|ROLLBACK|WITH|RECURSIVE|UNION|ALL|EXISTS|CASE|WHEN|THEN|ELSE|END|OVER|PARTITION|ASC|DESC|NULLS|FIRST|LAST|BETWEEN|LIKE|ILIKE|COALESCE|SCHEMA|RETURNING|TRUE|FALSE|EXPLAIN|ANALYZE|USING|CASCADE|ROWS|PRECEDING|FOLLOWING|CURRENT|ROW|UNBOUNDED|INTERSECT|EXCEPT|LATERAL|INTEGER|TEXT|NUMERIC|DATE|BOOLEAN|SERIAL|VARCHAR|TIMESTAMP|SMALLINT|BIGINT|CHAR)\b/gi;
function sqHl(t) {
  const parts = [];
  let rest = t;
  const cm = rest.indexOf("--");
  let tail = "";
  if (cm >= 0 && rest.slice(0, cm).split("'").length % 2 === 1) {
    tail = `<span class="c">${esc(rest.slice(cm))}</span>`;
    rest = rest.slice(0, cm);
  }
  rest.split(/('(?:[^']|'')*')/).forEach((seg, i) => {
    if (i % 2) parts.push(`<span class="s">${esc(seg)}</span>`);
    else parts.push(esc(seg).replace(SQ_KW, (m) => `<span class="k">${m}</span>`).replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="m">$1</span>'));
  });
  return parts.join("") + tail;
}

// src/js/49-sql-practice.js
import { lrPremOpen } from "lr-shell";
import { $ as $2, esc as esc2, store as store2 } from "lr-shell";
import { sqInline as sqInline2 } from "lr-shell";
import { routeSync } from "lr-shell";
var sqp = { id: null, lvl: "all", only: false, busy: false, out: null, verdict: null };
var SQP_LV = [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]];
var sqpById = (id) => SQL_PROBLEMS.find((p) => p.id === id);
function sqpState() {
  try {
    return JSON.parse(store2.get("lr.sql.prob") || "{}");
  } catch (e) {
    return {};
  }
}
function sqpSave(id, patch) {
  const s = sqpState();
  s[id] = Object.assign(s[id] || {}, patch);
  store2.set("lr.sql.prob", JSON.stringify(s));
}
function sqpNum(p) {
  return SQL_PROBLEMS.indexOf(p) + 1;
}
function sqlPracticeRoute() {
  return sqp.id ? "/" + sqp.id : "";
}
function sqlPracticeOpen(id) {
  sqp.id = id && sqpById(id) ? id : null;
  sqp.out = null;
  sqp.verdict = null;
}
function sqlPracticeList() {
  if (sqp.id && lrPremOpen(sqpById(sqp.id), /* @__PURE__ */ ((id) => () => {
    sqlPracticeOpen(id);
    sqGo("practice");
  })(sqp.id))) sqp.id = null;
  if (sqp.id) return sqpPage(sqpById(sqp.id));
  const st = sqpState(), solved = SQL_PROBLEMS.filter((p) => st[p.id] && st[p.id].solved).length;
  const list = SQL_PROBLEMS.filter((p) => (sqp.lvl === "all" || p.level === sqp.lvl) && (!sqp.only || !(st[p.id] && st[p.id].solved)));
  const groups = SQP_LV.map(([k, t]) => {
    const ps = list.filter((p) => p.level === k);
    if (!ps.length) return "";
    const done = SQL_PROBLEMS.filter((p) => p.level === k && st[p.id] && st[p.id].solved).length, all = SQL_PROBLEMS.filter((p) => p.level === k).length;
    return `<section class="sqp-g"><h2>${t} <small>${done} of ${all} solved</small></h2><ol class="sqp-list">${ps.map((p) => {
      const s = st[p.id] || {};
      return `<li><button type="button" class="sqp-item${s.solved ? " done" : ""}" data-sqp="${p.id}"><span class="n tnum">${sqpNum(p)}</span><span class="t">${esc2(p.title)}</span><span class="d">${esc2((SQL_DATASETS.find((d) => d.id === p.dataset) || {}).title || p.dataset)}</span><span class="s">${s.solved ? "Solved" : s.tried ? "Tried" : ""}</span></button></li>`;
    }).join("")}</ol></section>`;
  }).join("");
  return `<div class="sqp-top"><p class="sqp-lede">${SQL_PROBLEMS.length} problems on the six practice databases. Your answer runs on real PostgreSQL and is checked twice: on the data you see, and on a changed copy of it. ${solved ? `<b>${solved} solved.</b>` : ""}</p>
    <div class="sqp-f" role="group" aria-label="Filter problems">${[["all", "All"], ...SQP_LV].map(([k, t]) => `<button type="button" class="ds-tb" data-sqlv="${k}" aria-pressed="${sqp.lvl === k}">${t}</button>`).join("")}
      <button type="button" class="ds-tb" data-sqonly="1" aria-pressed="${sqp.only}">Unsolved only</button></div></div>
    ${groups || '<p class="sq-muted">Every problem here is solved. Clear the filter to see them all.</p>'}`;
}
function sqpPage(p) {
  const st = sqpState()[p.id] || {}, ds = SQL_DATASETS.find((d) => d.id === p.dataset) || {};
  const i = SQL_PROBLEMS.indexOf(p), prev = SQL_PROBLEMS[i - 1], next = SQL_PROBLEMS[i + 1];
  const hints = p.hints || [], shown = st.hint || 0;
  const learn = (p.topics || []).filter((t) => SQL_CONCEPTS[t]).map((t) => `<button type="button" class="link-btn inline" data-sqlearn="${t}">${esc2(SQL_CONCEPTS[t].title.split(":")[0])}</button>`).join(", ");
  const ed = store2.get("lr.sql.pe." + p.id) || `-- ${ds.name || p.dataset}: ${(p.tables || ds.tables || []).join(", ")}
`;
  return `<div class="sqp-page">
    <div class="sqp-nav"><button type="button" class="link-btn" data-sqback="1">All problems</button><span class="spacer"></span>
      ${prev ? `<button type="button" class="btn sm" data-sqp="${prev.id}">Previous</button>` : ""}${next ? `<button type="button" class="btn sm" data-sqp="${next.id}">Next</button>` : ""}</div>
    <div class="sqp-cols">
      <section class="sqp-l" aria-label="Problem">
        <p class="sqp-meta"><span class="sqp-lv ${p.level}">${esc2(p.level[0].toUpperCase() + p.level.slice(1))}</span> Problem ${sqpNum(p)} · ${esc2(ds.title || p.dataset)} database${st.solved ? ' · <b class="ok">Solved</b>' : ""}</p>
        <h1>${esc2(p.title)}</h1>
        ${String(p.prompt).trim().split(/\n\s*\n/).map((x) => `<p>${sqInline2(x.trim())}</p>`).join("")}
        ${p.ordered ? '<p class="sqp-note">Row order matters for this one.</p>' : `<p class="sqp-note">Row order doesn't matter.</p>`}
        <p class="sqp-tbls">Tables: ${(p.tables || ds.tables || []).map((t) => `<button type="button" class="ds-tb" data-sqpeek="${esc2(t)}">${esc2(t)}</button>`).join(" ")}</p>
        ${learn ? `<p class="sqp-learn">Lessons that help: ${learn}</p>` : ""}
        <div class="sqp-hints">${hints.slice(0, shown).map((h, k) => `<p class="sqp-hint"><b>Hint ${k + 1}</b> ${sqInline2(h)}</p>`).join("")}
          ${shown < hints.length ? `<button type="button" class="btn sm" data-sqhint="1">${shown ? "Another hint" : "Show a hint"} (${hints.length - shown} left)</button>` : ""}</div>
        <div class="sqp-sol">${st.solved || st.shown ? `<p class="sqp-sh">${st.solved ? "A reference solution" : "Solution"}</p><pre class="sqp-code">${esc2(p.solution.trim())}</pre>${p.explain ? String(p.explain).trim().split(/\n\s*\n/).map((x) => `<p>${sqInline2(x.trim())}</p>`).join("") : ""}` : `<button type="button" class="link-btn" data-sqshow="1">Show the solution</button>`}</div>
      </section>
      <section class="sqp-r" aria-label="Your SQL">
        <div class="sq-bar"><button type="button" class="btn-ink sm" id="sqp-run" title="Run (Ctrl+Enter)">${DS_ICON.play}<span>Run</span></button>
          <button type="button" class="btn sm" id="sqp-sub" title="Check your answer on real PostgreSQL">Submit</button>
          <button type="button" class="btn sm" id="sqp-reset" title="Clear the editor">Clear</button><span class="spacer"></span><span class="sq-state" id="sqp-state" aria-live="polite"></span></div>
        <textarea class="sq-ed sqp-ed" id="sqp-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your SQL">${esc2(ed)}</textarea>
        <div class="sqp-out" id="sqp-out" aria-live="polite">${sqpOutHtml()}</div>
      </section>
    </div></div>`;
}
function sqlPracticeWire(box) {
  box.querySelectorAll("[data-sqp]").forEach((b) => b.onclick = () => {
    sqlPracticeOpen(b.dataset.sqp);
    renderSql();
    routeSync();
    window.scrollTo(0, 0);
  });
  box.querySelectorAll("[data-sqlv]").forEach((b) => b.onclick = () => {
    sqp.lvl = b.dataset.sqlv;
    renderSql();
  });
  box.querySelectorAll("[data-sqonly]").forEach((b) => b.onclick = () => {
    sqp.only = !sqp.only;
    renderSql();
  });
  box.querySelectorAll("[data-sqback]").forEach((b) => b.onclick = () => {
    sqlPracticeOpen(null);
    renderSql();
    routeSync();
  });
  box.querySelectorAll("[data-sqlearn]").forEach((b) => b.onclick = () => sqGo("learn", b.dataset.sqlearn));
  const p = sqp.id && sqpById(sqp.id);
  if (!p) return;
  const ed = $2("#sqp-ed");
  ed.oninput = () => store2.set("lr.sql.pe." + p.id, ed.value);
  ed.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      sqpRun(p, false);
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      ed.setRangeText("  ", ed.selectionStart, ed.selectionEnd, "end");
      ed.dispatchEvent(new Event("input"));
    }
  };
  $2("#sqp-run").onclick = () => sqpRun(p, false);
  $2("#sqp-sub").onclick = () => sqpRun(p, true);
  $2("#sqp-reset").onclick = () => {
    ed.value = "";
    store2.set("lr.sql.pe." + p.id, "");
    ed.focus();
  };
  box.querySelectorAll("[data-sqhint]").forEach((b) => b.onclick = () => {
    sqpSave(p.id, { hint: (sqpState()[p.id] || {}).hint + 1 || 1 });
    renderSql();
  });
  box.querySelectorAll("[data-sqshow]").forEach((b) => b.onclick = () => {
    sqpSave(p.id, { shown: true });
    renderSql();
  });
  box.querySelectorAll("[data-sqpeek]").forEach((b) => b.onclick = () => {
    const t = b.dataset.sqpeek;
    ed.value = `${ed.value.replace(/\s*$/, "")}
SELECT *
FROM ${t}
LIMIT 10;`.replace(/^\n/, "");
    store2.set("lr.sql.pe." + p.id, ed.value);
    sqpRun(p, false);
  });
}
function sqpSetup(p, changed) {
  const d = SQL_DATASETS.find((x) => x.id === p.dataset);
  const tweak = p.tweak != null ? p.tweak : d && d.tweak || "";
  return (d ? d.sql + "\n" : "") + (p.setup || "") + "\n" + (changed ? tweak : "");
}
async function sqpRunOn(p, sql, changed) {
  return sqlLab(sqpSetup(p, changed), async (db) => {
    const rs = await sqlRunScript(db, sql);
    const bad = rs.find((r) => r.err);
    if (bad) return { err: bad.err, sql: bad.sql, all: rs };
    if (p.check) {
      const c = await sqlRunScript(db, p.check);
      return { res: c[c.length - 1], all: rs };
    }
    const last = [...rs].reverse().find((r) => r.fields && r.fields.length);
    return last ? { res: last, all: rs } : { none: true, all: rs };
  });
}
var sqpCell = (v) => {
  const s = sqlFmt(v);
  if (s === null) return null;
  return /^-?\d+(\.\d+)?$/.test(s) ? String(Number(s)) : s;
};
var sqpRowKey = (r) => JSON.stringify(r.map(sqpCell));
function sqpCompare(p, want, got) {
  if (got.err) return { ok: false, why: `PostgreSQL rejected your SQL: ${got.err.message}` };
  if (got.none) return { ok: false, why: p.check ? "Your SQL ran, but the check found nothing to compare." : "Your SQL ran but returned no result table. End with the SELECT that answers the question." };
  const W = want.res, G = got.res;
  if (W.fields.length !== G.fields.length) return { ok: false, why: `Your result has ${sqPl(G.fields.length, "column")}; the answer has ${W.fields.length} (${W.fields.map((f) => f.name).join(", ")}).` };
  const wk = W.rows.map(sqpRowKey), gk = G.rows.map(sqpRowKey);
  if (p.ordered) {
    if (wk.join("\n") === gk.join("\n")) return { ok: true };
  } else if ([...wk].sort().join("\n") === [...gk].sort().join("\n")) return { ok: true };
  const left = /* @__PURE__ */ new Map();
  gk.forEach((k) => left.set(k, (left.get(k) || 0) + 1));
  const missing = [], extra = [];
  wk.forEach((k, i) => {
    if (left.get(k)) left.set(k, left.get(k) - 1);
    else missing.push(W.rows[i]);
  });
  G.rows.forEach((r, i) => {
    const k = gk[i];
    const n = wk.filter((x) => x === k).length, m = gk.slice(0, i + 1).filter((x) => x === k).length;
    if (m > n) extra.push(r);
  });
  if (!missing.length && !extra.length) return { ok: false, why: "You have the right rows, but not in the order asked for.", W, G };
  return { ok: false, why: `${W.rows.length} rows expected, you returned ${G.rows.length}.${missing.length ? ` ${sqPl(missing.length, "row")} missing` : ""}${missing.length && extra.length ? "," : ""}${extra.length ? ` ${sqPl(extra.length, "row")} that shouldn't be there` : ""}.`, missing, extra, W, G };
}
async function sqpRun(p, judge) {
  if (sqp.busy) return;
  const sql = $2("#sqp-ed").value;
  if (!sql.replace(/--[^\n]*/g, "").trim()) {
    $2("#sqp-state").textContent = "Write some SQL first.";
    return;
  }
  sqp.busy = true;
  $2("#sqp-state").textContent = judge ? "Checking on real PostgreSQL…" : "Running…";
  try {
    if (!judge) {
      sqp.out = await sqpRunOn(p, sql, false);
      sqp.verdict = null;
    } else {
      const runs = [];
      for (const [label, changed] of [["on the practice data", false], ["on a changed copy of the data", true]]) {
        const want = await sqpRunOn(p, p.solution, changed);
        if (want.err || want.none) throw new Error(`The reference solution failed ${label}: ${want.err ? want.err.message : "no result"}. This is a bug in the problem, not your answer.`);
        const got = await sqpRunOn(p, sql, changed);
        runs.push({ label, ...sqpCompare(p, want, got) });
        if (!runs[runs.length - 1].ok) break;
        if (!changed) sqp.out = got;
      }
      const ok = runs.length === 2 && runs.every((r) => r.ok);
      sqp.verdict = { ok, runs };
      sqpSave(p.id, ok ? { solved: true, tried: true, at: Date.now() } : { tried: true });
      if (!ok && runs[runs.length - 1].G) sqp.out = { res: runs[runs.length - 1].G };
    }
  } catch (e) {
    sqp.verdict = { ok: false, runs: [{ label: "", why: e.message }] };
  } finally {
    sqp.busy = false;
  }
  if (judge && sqp.verdict && sqp.verdict.ok) {
    renderSql();
    return;
  }
  $2("#sqp-state").textContent = "";
  $2("#sqp-out").innerHTML = sqpOutHtml();
}
function sqpGrid(r, cap) {
  if (!r || !r.fields) return "";
  const show = r.rows.slice(0, 200);
  return `<div class="sq-gridw"><table class="sq-grid"><caption>${esc2(cap || sqPl(r.rows.length, "row"))}${r.rows.length > 200 ? ", first 200 shown" : ""}</caption><thead><tr>${r.fields.map((f) => `<th>${esc2(f.name)}</th>`).join("")}</tr></thead>
    <tbody>${show.map((row) => `<tr>${row.map((v) => {
    const s = sqlFmt(v);
    return s === null ? '<td class="null">NULL</td>' : `<td>${esc2(s)}</td>`;
  }).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function sqpOutHtml() {
  const v = sqp.verdict, o = sqp.out;
  let h = "";
  if (v) {
    const last = v.runs[v.runs.length - 1];
    h += v.ok ? `<div class="sqp-v ok" role="status"><b>Correct.</b> Your answer matches on the practice data and on a changed copy of it.</div>` : `<div class="sqp-v bad" role="status"><b>Not yet${last.label ? ` (${esc2(last.label)})` : ""}.</b> ${esc2(last.why)}</div>`;
    if (!v.ok && last.missing && last.missing.length) h += sqpGrid({ fields: last.W.fields, rows: last.missing.slice(0, 5) }, `rows the answer has that yours doesn't${last.missing.length > 5 ? " (first 5)" : ""}`);
    if (!v.ok && last.extra && last.extra.length) h += sqpGrid({ fields: last.G.fields, rows: last.extra.slice(0, 5) }, `rows yours has that the answer doesn't${last.extra.length > 5 ? " (first 5)" : ""}`);
  }
  if (o) {
    if (o.err) h += spErrBox(o.err, o.sql);
    else if (o.none) h += '<p class="sq-muted">It ran. There was no result table to show.</p>';
    else if (o.res) h += sqpGrid(o.res, `your result: ${sqPl(o.res.rows.length, "row")}`);
  }
  return h || '<p class="sq-muted">Run shows your result on the practice data. Submit checks it against the answer, on the data and on a changed copy.</p>';
}
window.LR_SQL_PRACTICE = {
  judge: async (id, sql) => {
    const p = sqpById(id);
    const out = [];
    for (const changed of [false, true]) {
      const want = await sqpRunOn(p, p.solution, changed);
      if (want.err || want.none) return { ok: false, broken: true, why: want.err ? want.err.message : "no result" };
      const got = await sqpRunOn(p, sql, changed);
      const c = sqpCompare(p, want, got);
      out.push({ changed, ok: c.ok, why: c.why, rows: want.res.rows.length });
      if (!c.ok) break;
    }
    return { ok: out.length === 2 && out.every((x) => x.ok), runs: out };
  },
  solutionOf: (id) => sqpById(id).solution,
  ids: () => SQL_PROBLEMS.map((p) => p.id),
  /* does the changed copy give a different reference answer? */
  differs: async (id) => {
    const p = sqpById(id);
    const a = await sqpRunOn(p, p.solution, false), b = await sqpRunOn(p, p.solution, true);
    if (!a.res || !b.res) return false;
    return a.res.rows.map(sqpRowKey).sort().join("\n") !== b.res.rows.map(sqpRowKey).sort().join("\n");
  }
};

// src/js/50-sql-interview.js
import { lrPremOpen as lrPremOpen2 } from "lr-shell";
import { esc as esc3, store as store3 } from "lr-shell";
import { sqInline as sqInline3 } from "lr-shell";
var sqi = { lvl: "all", area: "all", open: {} };
var SQI_LV = ["Junior", "Mid-level", "Senior"];
var SQI_RATES = [["good", "I had it"], ["part", "Partly"], ["miss", "Missed it"]];
function sqiState() {
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  SQL_INTERVIEW.forEach((q) => {
    if (R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? { r: R[q.id].r } : {});
  });
  return out;
}
function sqiSave(id, patch) {
  if (patch.r) iqSet(IQ_RATE, id, () => ({ r: patch.r, at: Date.now() }));
  const rest = Object.assign({}, patch);
  delete rest.r;
  if (Object.keys(rest).length) iqSet(IQ_ANS, id, (cur) => Object.assign({}, cur, rest));
}
function sqlTryCode(ds, code) {
  sq.ds = ds;
  store3.set("lr.sql.ds", ds);
  store3.set("lr.sql.ed." + ds, code.trim() + "\n");
  sqGo("play");
}
function sqiSee(ref) {
  const [kind, id] = ref.split("/");
  if (kind === "sql" && SQL_CONCEPTS[id]) return { t: SQL_CONCEPTS[id].title.split(":")[0], k: "Lesson", go: `data-sqlearn="${id}"` };
  if (kind === "sqlp") {
    const p = SQL_PROBLEMS.find((x) => x.id === id);
    if (p) return { t: p.title, k: "Problem", go: `data-sqp="${id}"` };
  }
  return null;
}
function sqlInterviewList() {
  const st = sqiState();
  const areas = [...new Set(SQL_INTERVIEW.map((q) => q.area))];
  const list = SQL_INTERVIEW.filter((q) => (sqi.lvl === "all" || q.level === sqi.lvl) && (sqi.area === "all" || q.area === sqi.area));
  const rated = SQL_INTERVIEW.filter((q) => st[q.id] && st[q.id].r).length, good = SQL_INTERVIEW.filter((q) => st[q.id] && st[q.id].r === "good").length;
  const byArea = areas.map((a) => {
    const qs = list.filter((q) => q.area === a);
    if (!qs.length) return "";
    return `<section class="sqi-g"><h2>${esc3(a)} <small>${qs.length}</small></h2>${qs.map((q) => sqiCard(q, st[q.id] || {})).join("")}</section>`;
  }).join("");
  return `<div class="sqp-top"><p class="sqp-lede">${SQL_INTERVIEW.length} questions from junior to senior. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ""}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[["all", "All levels"], ...SQI_LV.map((l) => [l, l])].map(([k, t]) => `<button type="button" class="ds-tb" data-sqilv="${k}" aria-pressed="${sqi.lvl === k}">${t}</button>`).join("")}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[["all", "All areas"], ...areas.map((a) => [a, a])].map(([k, t]) => `<button type="button" class="ds-tb" data-sqiarea="${esc3(k)}" aria-pressed="${sqi.area === k}">${esc3(t)}</button>`).join("")}</div></div>
    ${byArea || '<p class="sq-muted">No questions match these filters.</p>'}`;
}
function sqiCard(q, s) {
  const open = !!sqi.open[q.id], ticks = s.ticks || [];
  const see = (q.see || []).map(sqiSee).filter(Boolean);
  return `<article class="sqi-q${open ? " open" : ""}" id="sqi-${q.id}">
    <button type="button" class="sqi-h" data-sqiopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level === "Junior" ? "easy" : q.level === "Senior" ? "hard" : "medium"}">${esc3(q.level)}</span><span class="t">${sqInline3(q.q)}</span><span class="r">${s.r ? esc3((SQI_RATES.find((x) => x[0] === s.r) || [])[1] || "") : ""}</span></button>
    ${open ? `<div class="sqi-b">
      ${q.code ? `<pre class="sqp-code">${esc3(q.code.trim())}</pre>` : ""}
      <textarea class="sqi-ans" data-sqians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc3(s.t || "")}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map((x) => `<p>${sqInline3(x.trim())}</p>`).join("")}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i) => `<li><label><input type="checkbox" data-sqitick="${q.id}" value="${i}" ${ticks.includes(i) ? "checked" : ""}> ${sqInline3(p)}</label></li>`).join("")}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${sqInline3(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${sqInline3(q.follow)}</p>
        ${see.length || q.code && q.ds ? `<p class="sqi-see">${q.code && q.ds ? `<button type="button" class="btn sm" data-sqitry="${q.id}">Run it in the Playground</button> ` : ""}${see.map((x) => `<button type="button" class="ds-tb" ${x.go}>${x.k}: ${esc3(x.t)}</button>`).join(" ")}</p>` : ""}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${SQI_RATES.map(([k, t]) => `<button type="button" class="ds-tb" data-sqirate="${q.id}" data-r="${k}" aria-pressed="${s.r === k}">${t}</button>`).join("")}</div></div>` : `<button type="button" class="btn-ink sm" data-sqishow="${q.id}">Show a strong answer</button>`}
    </div>` : ""}
  </article>`;
}
function sqlInterviewWire(box) {
  const re = (id) => {
    renderSql();
    const el = document.getElementById("sqi-" + id);
    if (el) el.scrollIntoView({ block: "nearest" });
  };
  box.querySelectorAll("[data-sqilv]").forEach((b) => b.onclick = () => {
    sqi.lvl = b.dataset.sqilv;
    renderSql();
  });
  box.querySelectorAll("[data-sqiarea]").forEach((b) => b.onclick = () => {
    sqi.area = b.dataset.sqiarea;
    renderSql();
  });
  box.querySelectorAll("[data-sqiopen]").forEach((b) => b.onclick = () => {
    const id = b.dataset.sqiopen, go = () => {
      sqi.open[id] = !sqi.open[id];
      re(id);
    };
    if (!lrPremOpen2(SQL_INTERVIEW.find((q) => q.id === id), go)) go();
  });
  box.querySelectorAll("[data-sqishow]").forEach((b) => b.onclick = () => {
    const id = b.dataset.sqishow, t = box.querySelector(`[data-sqians="${id}"]`);
    sqiSave(id, { shown: true, t: t ? t.value : "" });
    re(id);
  });
  box.querySelectorAll("[data-sqians]").forEach((t) => t.oninput = () => sqiSave(t.dataset.sqians, { t: t.value }));
  box.querySelectorAll("[data-sqitick]").forEach((c) => c.onchange = () => {
    const id = c.dataset.sqitick;
    const ticks = [...box.querySelectorAll(`[data-sqitick="${id}"]`)].filter((x) => x.checked).map((x) => +x.value);
    sqiSave(id, { ticks });
  });
  box.querySelectorAll("[data-sqirate]").forEach((b) => b.onclick = () => {
    sqiSave(b.dataset.sqirate, { r: b.dataset.r });
    re(b.dataset.sqirate);
  });
  box.querySelectorAll("[data-sqlearn]").forEach((b) => b.onclick = () => sqGo("learn", b.dataset.sqlearn));
  box.querySelectorAll(".sqi-see [data-sqp]").forEach((b) => b.onclick = () => {
    sqlPracticeOpen(b.dataset.sqp);
    sqGo("practice");
  });
  box.querySelectorAll("[data-sqitry]").forEach((b) => b.onclick = () => {
    const q = SQL_INTERVIEW.find((x) => x.id === b.dataset.sqitry);
    if (q) sqlTryCode(q.ds, q.code);
  });
}
window.LR_SQL_INTERVIEW = {
  ids: () => SQL_INTERVIEW.filter((q) => q.code).map((q) => q.id),
  run: (id) => {
    const q = SQL_INTERVIEW.find((x) => x.id === id), d = SQL_DATASETS.find((x) => x.id === q.ds);
    return sqlLab(d.sql, async (db) => {
      const rs = await sqlRunScript(db, q.code);
      const bad = rs.find((r) => r.err);
      return { err: bad ? bad.err.message : null, rows: Math.max(0, ...rs.map((r) => r.rows ? r.rows.length : 0)) };
    });
  }
};

// src/js/42-sql-page.js
var sq = { tab: "learn", id: null, q: "", open: { 1: true }, ds: store4.get("lr.sql.ds") || "shop" };
var SQL_ORDER = SQL_LEVELS.flatMap((l) => l.concepts.filter((id) => SQL_CONCEPTS[id]));
function sqP(id) {
  try {
    return JSON.parse(store4.get("lr.sql.p." + id) || "{}");
  } catch (e) {
    return {};
  }
}
function sqSave(id, f) {
  const p = sqP(id);
  f(p);
  p.at = Date.now();
  store4.set("lr.sql.p." + id, JSON.stringify(p));
}
var sqDone = (id) => !!sqP(id).watched;
function sqLevelOf(id) {
  return SQL_LEVELS.find((l) => l.concepts.includes(id));
}
function sqTabs() {
  const T = [["learn", "Learn", DS_ICON.learn], ["play", "Playground", DS_ICON.flask]];
  if (SQL_PROBLEMS.length) T.push(["practice", "Practice", DS_ICON.code]);
  if (SQL_INTERVIEW.length) T.push(["interview", "Interview", DS_ICON.learn]);
  return `<nav class="ds-tabs" role="tablist" aria-label="SQL sections">${T.map(([k, t, i]) => `<button type="button" role="tab" class="ds-tab" data-sqtab="${k}" aria-selected="${sq.tab === k}">${i}<span>${t}</span></button>`).join("")}</nav>`;
}
function sqStop() {
  if (typeof sqlLessonStop === "function") sqlLessonStop();
}
function renderSql() {
  const box = $3("#sql");
  if (!box) return;
  sqStop();
  if (sq.tab === "learn" && sq.id && SQL_CONCEPTS[sq.id]) return sqlRenderLesson();
  if (sq.tab === "play") {
    box.innerHTML = `<div class="sq-pg-wrap"><div class="lr-subbar sq-sub">${lrAreaBack("databases")}<span class="lr-crumb">SQL and Relational Databases</span><span class="spacer"></span>${sqTabs()}</div><div id="sq-play"></div></div>`;
    sqWireTabs(box);
    sqlPlayground($3("#sq-play"));
    return;
  }
  let body = "";
  if (sq.tab === "learn") body = sqIndex();
  else if (sq.tab === "practice" && typeof sqlPracticeList === "function") body = sqlPracticeList();
  else if (sq.tab === "interview" && typeof sqlInterviewList === "function") body = sqlInterviewList();
  const lede = "Write real SQL against a real PostgreSQL database running in your browser, then watch what it does: rows filtered, joined and grouped, index pages searched, transactions kept apart.";
  const head = sq.tab === "learn" ? sqHero(lede) : `<header class="ds-head"><h1>SQL and Relational Databases</h1><p class="ds-lede">${esc4(lede)}</p></header>`;
  box.innerHTML = `<div class="ds-in db-mod"><div class="sq-crumbs">${lrAreaBack("databases")}</div>${head}${sqTabs()}<div class="ds-body">${body}</div></div>`;
  sqWireTabs(box);
  if (sq.tab === "learn") {
    sqWireIndex(box);
    dbMachine($3("#sq-mach"), "sql", { live: true, title: "Live: an app on PostgreSQL" });
  } else if (sq.tab === "practice" && typeof sqlPracticeWire === "function") sqlPracticeWire(box);
  else if (sq.tab === "interview" && typeof sqlInterviewWire === "function") sqlInterviewWire(box);
}
function sqWireTabs(box) {
  const tabs = [...box.querySelectorAll("[data-sqtab]")];
  tabs.forEach((b, i) => {
    b.onclick = () => sqGo(b.dataset.sqtab);
    b.tabIndex = b.getAttribute("aria-selected") === "true" ? 0 : -1;
    b.onkeydown = (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const n = tabs[(i + d + tabs.length) % tabs.length];
      n.focus();
      n.click();
    };
  });
}
function sqGo(tab, id) {
  sq.tab = tab;
  sq.id = id || null;
  if (mode !== "sql") setMode("sql");
  else {
    renderSql();
    routeSync2();
  }
  window.scrollTo(0, 0);
}
function sqOpen(id) {
  sqGo("learn", id);
}
function sqNext() {
  const last = SQL_ORDER.map((id2) => [id2, sqP(id2).at || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])[0];
  if (last && !sqDone(last[0])) return { id: last[0], why: "Continue where you left off" };
  const id = SQL_ORDER.find((x) => !sqDone(x));
  return id ? { id, why: last ? "Next lesson" : "Start here" } : null;
}
function sqRows(l, cur) {
  const qq = sq.q.trim().toLowerCase();
  return l.concepts.filter((id) => SQL_CONCEPTS[id]).filter((id) => !qq || SQL_CONCEPTS[id].title.toLowerCase().includes(qq) || (SQL_CONCEPTS[id].keywords || []).some((k) => k.toLowerCase().includes(qq))).map((id) => {
    const C = SQL_CONCEPTS[id], p = sqP(id), st = p.watched ? "done" : p.at ? "started" : "";
    const ico = st === "done" ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st === "started" ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t${cur === id ? " cur" : ""}"><button type="button" data-sqles="${id}" ${cur === id ? 'aria-current="page"' : ""}>${ico}<span class="ds-tn">${esc4(C.title)}</span>${C.engine === "model" ? '<span class="ds-tl db-model-t" title="This lesson runs on a labelled teaching model, not on PostgreSQL">teaching model</span>' : ""}</button></li>`;
  }).join("");
}
function sqHero(lede) {
  const nx = sqNext();
  return dbHero({
    id: "sq-mach",
    kick: "Course 1 · Databases",
    title: "SQL and Relational Databases",
    lede,
    facts: [[SQL_ORDER.length, "lessons"], [SQL_LEVELS.length, "levels"], [SQL_DATASETS.length, "practice databases"]].concat(SQL_PROBLEMS.length ? [[SQL_PROBLEMS.length, "problems"]] : []),
    done: SQL_ORDER.filter(sqDone).length,
    all: SQL_ORDER.length,
    next: nx ? { attr: `data-sqles="${nx.id}"`, text: `${nx.why}: ${SQL_CONCEPTS[nx.id].title}` } : null
  });
}
function sqIndex() {
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="sq-q" placeholder="Find a topic, like LEFT JOIN" value="${esc4(sq.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${SQL_LEVELS.map((l) => {
    const ids = l.concepts.filter((id) => SQL_CONCEPTS[id]);
    if (!ids.length) return "";
    const rows = sqRows(l);
    if (sq.q && !rows) return "";
    const open = sq.q || sq.open[l.n], d = ids.filter(sqDone).length;
    return `<li class="ds-mod${open ? " open" : ""}"><button type="button" class="ds-mh" data-sqlv="${l.n}" aria-expanded="${!!open}">${lrRing("ds-mn", String(l.n).padStart(2, "0"), d, ids.length)}<span class="ds-mt"><b>${esc4(l.title)}</b><span>${esc4(l.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${d}/${ids.length}</span> lessons<span class="db-mbar" aria-hidden="true"><i style="width:${Math.round(100 * d / ids.length)}%"></i></span></span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics" ${open ? "" : "hidden"}>${rows}</ul></li>`;
  }).join("")}</ol></div>`;
}
function sqWireIndex(box) {
  box.querySelectorAll("[data-sqles]").forEach((b) => b.onclick = () => sqOpen(b.dataset.sqles));
  box.querySelectorAll("[data-sqlv]").forEach((b) => b.onclick = () => {
    const n = b.dataset.sqlv;
    sq.open[n] = !sq.open[n];
    const li = b.parentElement, ul = li.querySelector(".ds-topics");
    ul.hidden = !sq.open[n];
    li.classList.toggle("open", !ul.hidden);
    b.setAttribute("aria-expanded", !ul.hidden);
  });
  const qi = box.querySelector("#sq-q");
  if (qi) qi.oninput = () => {
    sq.q = qi.value;
    const pos = qi.selectionStart;
    renderSql();
    const n = $3("#sq-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
}
PAGES.sql = {
  el: "#sql",
  tab: "databases",
  render: renderSql,
  stop: sqStop,
  home() {
    sqStop();
    sq.id = null;
    sq.tab = "learn";
    renderSql();
    routeSync2();
  },
  route: () => sq.tab === "learn" ? sq.id ? "/learn/" + sq.id : "" : sq.tab === "play" ? "/play/" + sq.ds : "/" + sq.tab + (sq.tab === "practice" && typeof sqlPracticeRoute === "function" ? sqlPracticeRoute() : ""),
  open(rest) {
    const p = (rest || "").split("/");
    if (p[0] === "learn" && SQL_CONCEPTS[p[1]]) {
      if (!(sq.tab === "learn" && sq.id === p[1] && $3("#sq-guide"))) {
        sq.tab = "learn";
        sq.id = p[1];
        renderSql();
      }
    } else if (p[0] === "play") {
      if (p[1] && SQL_DATASETS.some((d) => d.id === p[1])) {
        sq.ds = p[1];
        store4.set("lr.sql.ds", sq.ds);
      }
      if (!(sq.tab === "play" && $3("#sq-play"))) {
        sq.tab = "play";
        renderSql();
      }
    } else if (p[0] === "practice" && SQL_PROBLEMS.length) {
      sq.tab = "practice";
      if (typeof sqlPracticeOpen === "function") sqlPracticeOpen(p[1]);
      renderSql();
    } else if (p[0] === "interview" && SQL_INTERVIEW.length) {
      sq.tab = "interview";
      renderSql();
    } else {
      sq.tab = "learn";
      sq.id = null;
      renderSql();
    }
  },
  search(add) {
    add("SQL and Relational Databases", "Databases · lessons, Playground and practice", () => sqGo("learn"));
    add("SQL Playground", "Databases · a real PostgreSQL database in your browser", () => sqGo("play"));
    SQL_ORDER.forEach((id) => add(SQL_CONCEPTS[id].title, "SQL lesson · " + sqLevelOf(id).title, () => sqOpen(id)));
  }
};
if (SQL_ORDER.length) lrTrack({
  id: "sql",
  stats: () => [[SQL_ORDER.length, "lessons"], [SQL_DATASETS.length, "practice databases"]].concat(SQL_PROBLEMS.length ? [[SQL_PROBLEMS.length, "problems"]] : []),
  progress: () => {
    const d = SQL_ORDER.filter(sqDone).length;
    return d ? `${d} of ${SQL_ORDER.length} done` : "";
  },
  pct: () => SQL_ORDER.filter(sqDone).length / Math.max(1, SQL_ORDER.length),
  next: () => {
    const n = sqNext();
    return n ? `${n.why === "Start here" ? "Start" : "Continue"}: ${SQL_CONCEPTS[n.id].title}` : "";
  },
  visual: (el) => dbMachine(el, "sql", { title: "Live: queries flowing into PostgreSQL" }),
  kb: sqlKb
});
function sqlKb() {
  const out = [], plain = (t) => String(t || "").replace(/\*\*/g, ""), lvOf = {};
  SQL_LEVELS.forEach((L) => L.concepts.forEach((id) => lvOf[id] = "Level " + L.n + ": " + L.title));
  SQL_ORDER.forEach((id) => {
    const C = SQL_CONCEPTS[id], open = () => sqGo("learn", id), base = { title: C.title, level: lvOf[id] || "", open };
    out.push(Object.assign({ id: id + ":idea", sec: "idea", text: plain([C.what, "Why it matters: " + C.need, "Analogy: " + C.analogy].concat(C.how || []).join(" ")), code: C.sql || "" }, base));
    const say = [...(C.steps || []).map((s) => [s.say, s.why].filter(Boolean).join(" ")), ...Object.values(C.say || {})].filter(Boolean);
    if (say.length) out.push(Object.assign({ id: id + ":steps", sec: "steps", text: plain("What the simulation shows: " + say.join(" ")) }, base));
    out.push(Object.assign({ id: id + ":recap", sec: "recap", text: plain(["Takeaways: " + (C.takeaways || []).join(" "), C.mistake ? "Common mistake: " + C.mistake : "", ...(C.quiz || []).map((q) => "Check yourself: " + q.q + " " + (q.why || ""))].join(" ")) }, base));
  });
  SQL_PROBLEMS.forEach((P) => {
    const open = () => {
      sqlPracticeOpen(P.id);
      sqGo("practice");
    }, base = { title: P.title, level: P.level[0].toUpperCase() + P.level.slice(1), open };
    out.push(Object.assign({ id: "p:" + P.id, sec: "problem", text: plain("SQL practice problem on the " + P.dataset + " database (" + P.tables.join(", ") + "): " + P.prompt) }, base));
    out.push(Object.assign({ id: "p:" + P.id + ":solution", sec: "approach", spoiler: true, text: plain(P.explain + " Hints: " + P.hints.join(" ")), code: P.solution }, base));
  });
  return out;
}
window.LR_SQL_DATA = { order: SQL_ORDER, concept: (id) => SQL_CONCEPTS[id], setup: (x) => sqlSetupOf(x), fmt: (v) => sqlFmt(v), datasets: SQL_DATASETS.map((d) => ({ id: d.id, tables: d.tables })) };

// src/js/43-sql-play.js
var sp = { db: null, err: "", out: null, plan: null, cmp: false, view: "res", busy: false, hist: null, chart: false };
var SP_SNIP = [
  ["Create a table", `CREATE TABLE wishlist (
  customer_id integer NOT NULL REFERENCES customers(customer_id),
  product_id  integer NOT NULL REFERENCES products(product_id),
  added_on    date NOT NULL DEFAULT current_date,
  PRIMARY KEY (customer_id, product_id)
);`, "shop"],
  ["Insert rows", `INSERT INTO wishlist (customer_id, product_id)
VALUES (1, 8), (1, 16), (4, 6);

SELECT * FROM wishlist;`, "shop"],
  ["Add an index", `CREATE INDEX orders_customer_idx ON orders (customer_id);

EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 8;`, "shop"],
  ["Transaction", `BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE account_id = 101;
UPDATE accounts SET balance = balance + 100 WHERE account_id = 102;
SELECT account_id, balance FROM accounts WHERE account_id IN (101, 102);
-- now run COMMIT; to keep it, or ROLLBACK; to undo both`, "bank"]
];
var SP_TYPES = { 16: "boolean", 20: "bigint", 21: "smallint", 23: "integer", 25: "text", 700: "real", 701: "double", 1042: "char", 1043: "varchar", 1082: "date", 1083: "time", 1114: "timestamp", 1184: "timestamptz", 1186: "interval", 1700: "numeric", 114: "json", 3802: "jsonb", 2950: "uuid", 1009: "text[]", 1007: "integer[]", 19: "name", 26: "oid", 18: "char", 1005: "smallint[]" };
var SP_NUM = /* @__PURE__ */ new Set([20, 21, 23, 700, 701, 1700]);
function spHist() {
  if (!sp.hist) {
    try {
      sp.hist = JSON.parse(store5.get("lr.sql.hist") || "[]");
    } catch (e) {
      sp.hist = [];
    }
  }
  return sp.hist;
}
function spEdKey(k) {
  return "lr.sql.ed." + sq.ds + (k ? "." + k : "");
}
function spStarter() {
  const d = SQL_DATASETS.find((x) => x.id === sq.ds);
  return `-- ${d.name}: ${d.blurb}
-- Press Run (Ctrl+Enter). Click a table on the left to look inside it.
SELECT *
FROM ${d.tables[0]}
LIMIT 10;`;
}
function sqlPlayground(host) {
  const d = SQL_DATASETS.find((x) => x.id === sq.ds) || SQL_DATASETS[0];
  sq.ds = d.id;
  sp.schema = null;
  host.innerHTML = `<div class="sq-pg${sp.cmp ? " cmp" : ""}">
    <aside class="sq-side" aria-label="Datasets and tables">
      <p class="sq-side-h">Practice databases</p>
      <div class="sq-dsl" role="tablist" aria-label="Dataset">${SQL_DATASETS.map((x) => `<button type="button" role="tab" data-spds="${x.id}" aria-selected="${x.id === d.id}"><b>${esc5(x.title)}</b><span>${esc5(x.name)}</span></button>`).join("")}</div>
      <p class="sq-side-h">Tables in <code>${d.id}</code></p>
      <div class="sq-tables" id="sp-tables"><p class="sq-muted">Starting PostgreSQL…</p></div>
      <button type="button" class="btn sm sq-reset" id="sp-reset" title="Drop this dataset's schema and build it again from the original rows">Reset ${esc5(d.title.toLowerCase())} data</button>
    </aside>
    <section class="sq-main" aria-label="SQL editor">
      <div class="sq-bar">
        <button type="button" class="btn-ink sm" id="sp-run" title="Run (Ctrl+Enter). With text selected, only the selection runs.">${DS_ICON.play}<span>Run</span></button>
        <button type="button" class="btn sm" id="sp-plan" title="Show how PostgreSQL runs the statement under the cursor (EXPLAIN ANALYZE)">Explain</button>
        <button type="button" class="btn sm" id="sp-cmp" aria-pressed="${sp.cmp}" title="Write a second query and compare the two">Compare</button>
        <span class="sq-snips">${SP_SNIP.map(([t], i) => `<button type="button" class="ds-tb" data-snip="${i}">${esc5(t)}</button>`).join("")}<button type="button" class="ds-tb" id="sp-gen">Generate rows</button></span>
        <span class="spacer"></span><span class="sq-state" id="sp-state" aria-live="polite"></span>
      </div>
      <div class="sq-eds">
        <label class="sq-edw"><span class="sq-edl">${sp.cmp ? "Query A" : "SQL"}</span><textarea class="sq-ed" id="sp-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="SQL to run">${esc5(store5.get(spEdKey()) || spStarter())}</textarea></label>
        ${sp.cmp ? `<label class="sq-edw"><span class="sq-edl">Query B</span><textarea class="sq-ed" id="sp-ed2" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Second query to compare">${esc5(store5.get(spEdKey("b")) || "")}</textarea></label>` : ""}
      </div>
      <div class="sq-gen" id="sp-genbox" hidden></div>
      <nav class="lr-strip sq-otabs" role="tablist" aria-label="Output">${[["res", "Results"], ["plan", "Plan"], ["er", "Relationships"], ["hist", "History"]].map(([k, t]) => `<button type="button" role="tab" data-spv="${k}" aria-selected="${sp.view === k}">${t}</button>`).join("")}</nav>
      <div class="sq-out" id="sp-out" aria-live="polite"></div>
    </section></div>`;
  const ed = $4("#sp-ed"), ed2 = $4("#sp-ed2");
  ed.oninput = () => store5.set(spEdKey(), ed.value);
  if (ed2) ed2.oninput = () => store5.set(spEdKey("b"), ed2.value);
  [ed, ed2].filter(Boolean).forEach((t) => t.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      spRun();
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      const s = t.selectionStart;
      t.setRangeText("  ", s, t.selectionEnd, "end");
      t.dispatchEvent(new Event("input"));
    }
  });
  $4("#sp-run").onclick = spRun;
  $4("#sp-plan").onclick = () => spExplain();
  $4("#sp-cmp").onclick = () => {
    sp.cmp = !sp.cmp;
    sp.out = null;
    sqlPlayground(host);
  };
  $4("#sp-reset").onclick = spReset;
  $4("#sp-gen").onclick = spGenOpen;
  host.querySelectorAll("[data-snip]").forEach((b) => b.onclick = () => {
    const [, text, ds] = SP_SNIP[+b.dataset.snip];
    if (ds !== sq.ds) {
      sq.ds = ds;
      store5.set("lr.sql.ds", ds);
      routeSync3();
      sqlPlayground(host);
    }
    const t = $4("#sp-ed");
    t.value = text;
    store5.set(spEdKey(), text);
    t.focus();
  });
  host.querySelectorAll("[data-spds]").forEach((b) => b.onclick = () => {
    sq.ds = b.dataset.spds;
    store5.set("lr.sql.ds", sq.ds);
    sp.out = null;
    sp.plan = null;
    routeSync3();
    sqlPlayground(host);
  });
  host.querySelectorAll("[data-spv]").forEach((b) => b.onclick = () => {
    sp.view = b.dataset.spv;
    host.querySelectorAll("[data-spv]").forEach((x) => x.setAttribute("aria-selected", x === b));
    spShow();
  });
  spShow();
  spBoot();
}
async function spBoot() {
  spState("Starting PostgreSQL… the first visit downloads the database engine (about 16 MB).", "wait");
  try {
    sp.db = await sqlPlayDb();
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    spState("", "");
    await spTables();
    if (sp.view === "er") spShow();
  } catch (e) {
    spState(e.message || String(e), "err");
    const t = $4("#sp-tables");
    if (t) t.innerHTML = `<p class="sq-err-t">${esc5(e.message || e)}</p>`;
  }
}
function spState(msg, kind) {
  const el = $4("#sp-state");
  if (!el) return;
  const tx = sp.db && sp.db.isInTransaction && sp.db.isInTransaction();
  const store_ = sp.db && sp.db.lrMemoryOnly ? '<span class="sq-chip warn" title="This browser does not allow IndexedDB here, so tables last until the page closes">Not saved</span>' : "";
  el.innerHTML = msg ? `<span class="sq-chip ${kind}">${kind === "wait" ? '<i class="sq-spin" aria-hidden="true"></i>' : ""}${esc5(msg)}</span>` : `${tx ? '<span class="sq-chip tx" title="Changes are not saved until you run COMMIT; ROLLBACK undoes them">Inside a transaction: COMMIT or ROLLBACK</span>' : ""}${store_}<span class="sq-chip ok"><i aria-hidden="true"></i>PostgreSQL ${sp.ver || ""}</span>`;
  if (sp.db && !sp.ver) sp.db.query("SHOW server_version").then((r) => {
    sp.ver = String(r.rows[0].server_version).split(" ")[0];
    if (!msg) spState("", "");
  }).catch(() => {
  });
}
async function spSchema() {
  const db = sp.db, s = sq.ds;
  const cols = (await db.query(`SELECT c.relname AS t, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS nn, a.attnum AS n
    FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid
    WHERE ns.nspname = $1 AND c.relkind IN ('r','p') AND a.attnum > 0 AND NOT a.attisdropped ORDER BY c.relname, a.attnum`, [s])).rows;
  const cons = (await db.query(`SELECT c.relname AS t, k.contype AS kind, k.conname AS name, (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.conkey) WITH ORDINALITY x(n, o) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.n) AS cols,
      r.relname AS ref, (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.confkey) WITH ORDINALITY x(n, o) JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = x.n) AS refcols
    FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace ns ON ns.oid = c.relnamespace LEFT JOIN pg_class r ON r.oid = k.confrelid
    WHERE ns.nspname = $1 AND k.contype IN ('p','f','u') ORDER BY c.relname, k.conname`, [s])).rows;
  const idx = (await db.query(`SELECT t.relname AS t, i.relname AS name, pg_get_indexdef(i.oid) AS def FROM pg_index x JOIN pg_class i ON i.oid = x.indexrelid JOIN pg_class t ON t.oid = x.indrelid JOIN pg_namespace ns ON ns.oid = t.relnamespace WHERE ns.nspname = $1 ORDER BY 1, 2`, [s])).rows;
  const T = {};
  cols.forEach((r) => {
    (T[r.t] = T[r.t] || { name: r.t, cols: [], pk: [], fk: [], uq: [], idx: [], rows: 0 }).cols.push({ name: r.col, type: r.type, nn: r.nn });
  });
  cons.forEach((k) => {
    const t = T[k.t];
    if (!t) return;
    if (k.kind === "p") t.pk = k.cols;
    else if (k.kind === "u") t.uq.push(k.cols);
    else t.fk.push({ cols: k.cols, ref: k.ref, refcols: k.refcols, name: k.name });
  });
  idx.forEach((i) => {
    if (T[i.t]) T[i.t].idx.push(i);
  });
  for (const t of Object.values(T)) t.rows = (await db.query(`SELECT count(*)::int AS n FROM ${s}.${JSON.stringify(t.name)}`)).rows[0].n;
  return Object.values(T);
}
async function spTables() {
  const box = $4("#sp-tables");
  if (!box || !sp.db) return;
  try {
    const now = await spSchema();
    if (!box.isConnected) return;
    sp.schema = now;
    spGenDraw();
    box.innerHTML = sp.schema.length ? sp.schema.map((t) => `<details class="sq-tbl"><summary><button type="button" class="link-btn" data-sptbl="${esc5(t.name)}" title="SELECT * FROM ${esc5(t.name)}">${esc5(t.name)}</button><span class="tnum">${t.rows.toLocaleString("en-US")} rows</span></summary>
      <ul>${t.cols.map((c) => {
      const pk = t.pk.includes(c.name), fk = t.fk.find((f) => f.cols.includes(c.name));
      return `<li><span class="sq-cn">${pk ? '<i class="sq-k pk" title="Primary key">PK</i>' : ""}${fk ? `<i class="sq-k fk" title="References ${esc5(fk.ref)}">FK</i>` : ""}${esc5(c.name)}</span><span class="sq-ct">${esc5(c.type)}${c.nn && !pk ? "" : ""}</span></li>`;
    }).join("")}</ul>
      ${t.idx.length ? `<p class="sq-idx">${t.idx.length} index${t.idx.length > 1 ? "es" : ""}: ${t.idx.map((i) => esc5(i.name)).join(", ")}</p>` : ""}</details>`).join("") : '<p class="sq-muted">No tables. Reset the data to build them again.</p>';
    box.querySelectorAll("[data-sptbl]").forEach((b) => b.onclick = (e) => {
      e.preventDefault();
      const t = $4("#sp-ed");
      t.value = `SELECT *
FROM ${b.dataset.sptbl}
LIMIT 20;`;
      store5.set(spEdKey(), t.value);
      spRun();
    });
  } catch (e) {
    box.innerHTML = `<p class="sq-err-t">${esc5(e.message)}</p>`;
  }
}
function spSelected(t) {
  return t.selectionEnd > t.selectionStart ? t.value.slice(t.selectionStart, t.selectionEnd) : t.value;
}
async function spRun() {
  if (sp.busy) return;
  if (!sp.db) {
    spState("The database is still starting. Try again in a moment.", "wait");
    return;
  }
  const t = $4("#sp-ed"), t2 = $4("#sp-ed2");
  const a = spSelected(t), off = t.selectionEnd > t.selectionStart ? t.selectionStart : 0;
  if (!a.trim()) return;
  sp.busy = true;
  $4("#sp-run").disabled = true;
  try {
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    const ra = await sqlRunScript(sp.db, a);
    let rb = null;
    if (sp.cmp && t2 && t2.value.trim()) rb = await sqlRunScript(sp.db, t2.value);
    sp.out = { a: ra, b: rb, off };
    if (sp.cmp && rb) sp.cmpPlans = await spComparePlans(ra, rb);
    const h = spHist();
    h.unshift({ sql: a.trim(), ds: sq.ds, t: Date.now(), ok: !ra.some((r) => r.err) });
    h.length = Math.min(h.length, 40);
    store5.set("lr.sql.hist", JSON.stringify(h));
    if (sp.view !== "res" && sp.view !== "er") {
      sp.view = "res";
      document.querySelectorAll("[data-spv]").forEach((x) => x.setAttribute("aria-selected", x.dataset.spv === "res"));
    }
    spShow();
    const bad = ra.find((r) => r.err);
    if (bad && bad.err.position) {
      const at = off + bad.at + bad.err.position - 1;
      t.focus();
      t.setSelectionRange(at, Math.min(t.value.length, at + 1));
    }
    if (ra.some((r) => /^(CREATE|DROP|ALTER|INSERT|UPDATE|DELETE|TRUNCATE|COMMIT|ROLLBACK|END)/.test(r.cmd || ""))) spTables();
  } finally {
    sp.busy = false;
    const b = $4("#sp-run");
    if (b) b.disabled = false;
    spState("", "");
  }
}
async function spComparePlans(ra, rb) {
  const last = (r) => [...r].reverse().find((x) => !x.err && /^(SELECT|WITH|TABLE|VALUES)$/.test(x.cmd));
  const qa = last(ra), qb = last(rb);
  if (!qa || !qb) return null;
  try {
    const [pa, pb] = [await sqlExplain(sp.db, qa.sql), await sqlExplain(sp.db, qb.sql)];
    return { a: sqlPlanTotals(pa), b: sqlPlanTotals(pb), same: spSameRows(qa, qb) };
  } catch (e) {
    return { err: e.message };
  }
}
function spSameRows(x, y) {
  if (x.fields.length !== y.fields.length) return false;
  const k = (r) => r.map((v) => sqlFmt(v)).join(""), a = x.rows.map(k).sort(), b = y.rows.map(k).sort();
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
function spCurrent() {
  const t = $4("#sp-ed");
  if (t.selectionEnd > t.selectionStart) return t.value.slice(t.selectionStart, t.selectionEnd);
  const parts = sqlSplit(t.value), at = t.selectionStart;
  return (parts.find((p) => at >= p.at && at <= p.at + p.sql.length + 1) || parts[parts.length - 1] || { sql: "" }).sql;
}
async function spExplain() {
  if (!sp.db) return;
  let s = spCurrent().replace(/^\s*explain\s*(\([^)]*\))?\s*(analyze\s+)?/i, "");
  if (!s.trim()) return;
  sp.view = "plan";
  document.querySelectorAll("[data-spv]").forEach((x) => x.setAttribute("aria-selected", x.dataset.spv === "plan"));
  try {
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    sp.plan = { sql: s, p: await sqlExplain(sp.db, s) };
  } catch (e) {
    sp.plan = { sql: s, err: sqlErr(e) };
  }
  spShow();
}
function spShow() {
  const o = $4("#sp-out");
  if (!o) return;
  if (sp.view === "res") o.innerHTML = spResults();
  else if (sp.view === "plan") o.innerHTML = sp.plan ? sp.plan.err ? spErrBox(sp.plan.err, sp.plan.sql) : sqlPlanView(sp.plan.p, sp.plan.sql) : '<p class="sq-muted sq-pad">Put the cursor in a query and press Explain. PostgreSQL runs it with EXPLAIN ANALYZE and you see each step it took, how many rows each step produced and how many 8 KB pages it read. A query that changes data is run inside a transaction and rolled back, so nothing changes.</p>';
  else if (sp.view === "er") {
    o.innerHTML = '<div class="sq-er" id="sp-er"></div>';
    if (sp.schema) sqlErDiagram($4("#sp-er"), sp.schema);
    else o.innerHTML = '<p class="sq-muted sq-pad">Loading the tables…</p>';
  } else o.innerHTML = spHistView();
  o.querySelectorAll("[data-hist]").forEach((b) => b.onclick = () => {
    const h = spHist()[+b.dataset.hist];
    if (h.ds !== sq.ds) {
      sq.ds = h.ds;
      store5.set("lr.sql.ds", h.ds);
      routeSync3();
      sqlPlayground($4("#sq-play"));
    }
    const t = $4("#sp-ed");
    t.value = h.sql;
    store5.set(spEdKey(), h.sql);
    spRun();
  });
  o.querySelectorAll("[data-chart]").forEach((b) => b.onclick = () => {
    sp.chart = !sp.chart;
    spShow();
  });
}
function spErrBox(e, sql) {
  return `<div class="sq-errbox" role="alert"><p class="sq-err-h">PostgreSQL said: ${esc5(e.message)}</p>${e.detail ? `<p>${esc5(e.detail)}</p>` : ""}${e.hint ? `<p><b>Hint</b> ${esc5(e.hint)}</p>` : ""}${e.position && sql ? `<pre class="sq-caret">${esc5(spCaret(sql, e.position))}</pre>` : ""}${e.code ? `<p class="sq-code-t">Error code ${esc5(e.code)}</p>` : ""}</div>`;
}
function spCaret(sql, pos) {
  const before = sql.slice(0, pos - 1), line = before.split("\n").length - 1, lines = sql.split("\n"), col = before.length - before.lastIndexOf("\n") - 1;
  return lines[line] + "\n" + " ".repeat(Math.max(0, col)) + "^";
}
function spResults() {
  if (!sp.out) return `<p class="sq-muted sq-pad">Results appear here. Every statement runs on PostgreSQL in this browser, and the tables you create are kept in this browser until you reset them.</p>`;
  const one = (list, label) => `<div class="sq-res">${label ? `<p class="sq-res-l">${label}</p>` : ""}${list.map((r) => spOne(r)).join("")}</div>`;
  let h = "";
  if (sp.out.b) {
    const c = sp.cmpPlans;
    h += c && !c.err ? `<div class="sq-cmp"><table class="sq-grid sq-cmpt"><thead><tr><th></th><th>Query A</th><th>Query B</th></tr></thead><tbody>
        <tr><th>Same rows</th><td colspan="2">${c.same ? "Yes: both return exactly the same rows (order ignored)" : "No: the results differ"}</td></tr>
        <tr><th>Execution time</th><td class="tnum">${c.a.ms.toFixed(3)} ms</td><td class="tnum">${c.b.ms.toFixed(3)} ms</td></tr>
        <tr><th>Pages read (8 KB)</th><td class="tnum">${c.a.pages}</td><td class="tnum">${c.b.pages}</td></tr>
        <tr><th>Rows thrown away by filters</th><td class="tnum">${c.a.removed}</td><td class="tnum">${c.b.removed}</td></tr>
        <tr><th>Planner's cost estimate</th><td class="tnum">${c.a.cost}</td><td class="tnum">${c.b.cost}</td></tr>
        <tr><th>Steps</th><td>${esc5(c.a.nodes.join(" → "))}</td><td>${esc5(c.b.nodes.join(" → "))}</td></tr></tbody></table>
        <p class="sq-muted">Measured with EXPLAIN (ANALYZE, BUFFERS) on the last query of each side. Times this small move a little from run to run; pages read do not.</p></div>` : c && c.err ? `<p class="sq-err-t">${esc5(c.err)}</p>` : "";
    h += `<div class="sq-two">${one(sp.out.a, "Query A")}${one(sp.out.b, "Query B")}</div>`;
  } else h += one(sp.out.a);
  return h;
}
function spOne(r) {
  const head = `<p class="sq-res-h"><code>${esc5(r.cmd || "SQL")}</code><span class="tnum">${r.ms < 1 ? r.ms.toFixed(2) : r.ms.toFixed(1)} ms</span></p>`;
  if (r.err) return `<div class="sq-stmt bad">${head}${spErrBox(r.err, r.sql)}</div>`;
  if (r.fields.length) {
    const N = r.rows.length, show = r.rows.slice(0, 500);
    const canChart = N > 1 && N <= 60 && r.fields.length >= 2 && !SP_NUM.has(r.fields[0].type) && r.fields.slice(1).some((f) => SP_NUM.has(f.type));
    const grid = `<div class="sq-gridw"><table class="sq-grid"><thead><tr>${r.fields.map((f) => `<th><span>${esc5(f.name)}</span><small>${esc5(SP_TYPES[f.type] || "type " + f.type)}</small></th>`).join("")}</tr></thead>
      <tbody>${show.map((row) => `<tr>${row.map((v, i) => {
      const s = sqlFmt(v);
      return s === null ? '<td class="null">NULL</td>' : `<td class="${SP_NUM.has(r.fields[i].type) ? "num" : ""}">${esc5(s)}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div>`;
    return `<div class="sq-stmt">${head}<p class="sq-res-n">${N.toLocaleString("en-US")} row${N === 1 ? "" : "s"}${N > 500 ? ", showing the first 500" : ""}${canChart ? ` <button type="button" class="link-btn inline" data-chart="1">${sp.chart ? "Show the table" : "Show as a chart"}</button>` : ""}</p>${canChart && sp.chart ? sqlBarChart(r) : grid}</div>`;
  }
  const n = r.affected;
  const say = /^(INSERT|UPDATE|DELETE|MERGE)$/.test(r.cmd) ? `${n} row${n === 1 ? "" : "s"} ${{ INSERT: "inserted", UPDATE: "updated", DELETE: "deleted", MERGE: "merged" }[r.cmd]}` : r.cmd === "BEGIN" ? "Transaction started. Nothing is saved until COMMIT." : r.cmd === "COMMIT" || r.cmd === "END" ? "Committed: the changes are saved." : r.cmd === "ROLLBACK" ? "Rolled back: every change since BEGIN is undone." : "Done.";
  return `<div class="sq-stmt">${head}<p class="sq-res-n">${esc5(say)}</p></div>`;
}
function sqlBarChart(r) {
  const vi = r.fields.findIndex((f, i) => i > 0 && SP_NUM.has(f.type)), rows = r.rows.map((x) => [sqlFmt(x[0]) ?? "NULL", x[vi] === null ? null : +x[vi]]);
  const max = Math.max(0, ...rows.map((x) => x[1] || 0)), min = Math.min(0, ...rows.map((x) => x[1] || 0)), span = max - min || 1;
  return `<figure class="sq-chart" aria-label="${esc5(r.fields[vi].name)} by ${esc5(r.fields[0].name)}"><figcaption>${esc5(r.fields[vi].name)} by ${esc5(r.fields[0].name)}</figcaption>
    ${rows.map(([k, v]) => `<div class="sq-cr"><span class="sq-ck" title="${esc5(k)}">${esc5(k)}</span><span class="sq-cb">${v === null ? "<em>NULL</em>" : `<i style="margin-left:${(100 * (Math.min(v, 0) - min) / span).toFixed(2)}%;width:${(100 * Math.abs(v) / span).toFixed(2)}%"></i>`}</span><span class="sq-cv tnum">${v === null ? "" : v.toLocaleString("en-US")}</span></div>`).join("")}</figure>`;
}
function spHistView() {
  const h = spHist();
  if (!h.length) return '<p class="sq-muted sq-pad">Queries you run are listed here, newest first, so you can run them again.</p>';
  return `<ol class="sq-hist">${h.map((x, i) => `<li><button type="button" data-hist="${i}"><code>${esc5(x.sql.length > 160 ? x.sql.slice(0, 158) + "…" : x.sql)}</code><span>${esc5(SQL_DATASETS.find((d) => d.id === x.ds)?.title || x.ds)} · ${new Date(x.t).toLocaleString()}${x.ok ? "" : " · failed"}</span></button></li>`).join("")}</ol>`;
}
async function spReset() {
  if (!sp.db) return;
  const d = SQL_DATASETS.find((x) => x.id === sq.ds);
  spState(`Rebuilding ${d.title.toLowerCase()}…`, "wait");
  try {
    if (sp.db.isInTransaction()) await sp.db.exec("ROLLBACK");
    await sqlEnsureDataset(sp.db, sq.ds, true);
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    sp.out = { a: [{ sql: "", cmd: "RESET", ms: 0, fields: [], rows: [], affected: 0 }], b: null, off: 0 };
    spShow();
    $4("#sp-out").innerHTML = `<p class="sq-muted sq-pad">The ${esc5(d.title.toLowerCase())} tables were dropped and built again from the original rows.</p>`;
    await spTables();
  } catch (e) {
    $4("#sp-out").innerHTML = spErrBox(sqlErr(e));
  }
  spState("", "");
}
function spGenOpen() {
  const box = $4("#sp-genbox");
  if (!box) return;
  if (!box.hidden) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  spGenDraw();
}
function spGenDraw() {
  const box = $4("#sp-genbox");
  if (!box || box.hidden) return;
  if (!sp.schema) {
    box.innerHTML = '<p class="sq-muted">Reading the tables…</p>';
    return;
  }
  if (!sp.schema.length) {
    box.innerHTML = '<p class="sq-muted">There are no tables to fill. Create one, or press Reset.</p>';
    return;
  }
  const names = sp.schema.map((t) => t.name), had = [...box.querySelectorAll("[data-gt]")], on = had.find((b) => b.getAttribute("aria-checked") === "true");
  if (had.length && had.map((b) => b.dataset.gt).join() === names.join()) return;
  let pick = on && names.includes(on.dataset.gt) ? on.dataset.gt : names[0];
  const rows = had.length ? $4("#sp-gn").value : 1e3;
  box.innerHTML = `<p class="sq-gen-h">Generate rows for a table</p><div class="sq-gen-t" role="radiogroup" aria-label="Table">${names.map((t) => `<button type="button" role="radio" data-gt="${esc5(t)}" aria-checked="${t === pick}">${esc5(t)}</button>`).join("")}</div>
    <label class="sq-gen-n">How many rows <input type="number" id="sp-gn" min="1" max="200000" value="${esc5(String(rows))}"></label><button type="button" class="btn-ink sm" id="sp-gw">Write the INSERT</button>
    <p class="sq-muted">The statement goes into the editor so you can read it first. Values follow a fixed pattern from each row's number, and foreign keys point at rows that exist.</p>`;
  box.querySelectorAll("[data-gt]").forEach((b) => b.onclick = () => {
    pick = b.dataset.gt;
    box.querySelectorAll("[data-gt]").forEach((x) => x.setAttribute("aria-checked", x === b));
  });
  $4("#sp-gw").onclick = () => {
    const n = Math.max(1, Math.min(2e5, Math.round(+$4("#sp-gn").value || 1e3)));
    const t = $4("#sp-ed");
    t.value = spGenSql(sp.schema.find((x) => x.name === pick), n);
    store5.set(spEdKey(), t.value);
    box.hidden = true;
    t.focus();
  };
}
function spGenSql(t, n) {
  const keyed = t.pk.length === 1 ? t.pk[0] : null;
  const cols = t.cols.filter((c) => !(keyed === c.name && /^(integer|bigint|smallint)$/.test(c.type)) || true);
  const exprs = cols.map((c) => {
    const fk = t.fk.find((f) => f.cols.length === 1 && f.cols[0] === c.name);
    if (fk) return `(SELECT ${fk.refcols[0]} FROM ${fk.ref} ORDER BY ${fk.refcols[0]} OFFSET (g * 7) % (SELECT count(*) FROM ${fk.ref}) LIMIT 1)`;
    if (c.name === keyed && /^(integer|bigint|smallint)$/.test(c.type)) return `(SELECT coalesce(max(${c.name}), 0) FROM ${t.name}) + g`;
    if (/^(integer|bigint)$/.test(c.type)) return "(g * 37) % 1000";
    if (c.type === "smallint") return "1 + g % 5";
    if (/^numeric/.test(c.type) || /double|real/.test(c.type)) return "round(((g * 37) % 10000) / 100.0, 2)";
    if (c.type === "boolean") return "g % 2 = 0";
    if (c.type === "date") return `date '2025-01-01' + g % 365`;
    if (/^timestamp/.test(c.type)) return `timestamp '2025-01-01 09:00' + g * interval '17 minutes'`;
    if (/^char/.test(c.type)) return `upper(substr(md5(g::text), 1, ${(/\((\d+)\)/.exec(c.type) || [0, 1])[1]}))`;
    if (/\[\]$/.test(c.type)) return `'{}'`;
    return `'${c.name} ' || g`;
  });
  return `-- ${n.toLocaleString("en-US")} generated rows for ${t.name}. Check constraints still apply: if one fails, PostgreSQL rejects the
-- whole statement and tells you which rule a row broke. Edit the expressions to fit.
INSERT INTO ${t.name} (${cols.map((c) => c.name).join(", ")})
SELECT ${exprs.map((e, i) => (i ? "       " : "") + e).join(",\n")}
FROM generate_series(1, ${n}) AS g
ON CONFLICT DO NOTHING;

SELECT count(*) FROM ${t.name};`;
}
var SQL_NODE_SAY = {
  "Seq Scan": "Reads every row of the table, page by page",
  "Index Scan": "Walks the index to the matching keys, then fetches each row from the table",
  "Index Only Scan": "Answers from the index alone, without visiting the table",
  "Bitmap Index Scan": "Collects the locations of matching rows from the index",
  "Bitmap Heap Scan": "Visits only the table pages the index pointed at",
  "Nested Loop": "For each row on one side, looks up matching rows on the other side",
  "Hash Join": "Builds a hash table from one side, then probes it with each row of the other",
  "Merge Join": "Walks two sorted inputs side by side, matching equal keys",
  "Hash": "Builds the in-memory hash table for the join above",
  "Sort": "Sorts its input",
  "Aggregate": "Combines rows into totals",
  "HashAggregate": "Groups rows using a hash table, then combines each group",
  "GroupAggregate": "Groups already-sorted rows and combines each group",
  "Limit": "Stops once it has enough rows",
  "Materialize": "Keeps its input in memory so it can be read again",
  "Memoize": "Remembers lookups it has already done",
  "Unique": "Drops repeated rows from sorted input",
  "Append": "Stacks the rows of its inputs one after another",
  "Result": "Computes values without reading a table",
  "WindowAgg": "Computes window functions over ordered rows",
  "CTE Scan": "Reads the rows a WITH query produced",
  "Subquery Scan": "Reads the rows of a subquery",
  "Incremental Sort": "Finishes sorting input that is already partly in order",
  "Gather": "Collects rows from parallel workers",
  "ModifyTable": "Writes the changes to the table",
  "Values Scan": "Reads the rows written in a VALUES list",
  "Function Scan": "Reads the rows a function returns",
  "SetOp": "Combines two inputs for INTERSECT or EXCEPT",
  "Recursive Union": "Repeats the recursive part until it finds no new rows",
  "WorkTable Scan": "Reads the rows found in the previous round of a recursive query"
};
function sqlPlanView(p, sql) {
  const T = sqlPlanTotals(p), maxMs = Math.max(1e-3, p.Plan["Actual Total Time"] || 0);
  const node = (n, depth) => {
    const loops = n["Actual Loops"] || 1, act = n["Actual Rows"], est = n["Plan Rows"], ms = n["Actual Total Time"], pages = (n["Shared Hit Blocks"] || 0) + (n["Shared Read Blocks"] || 0);
    const what = [
      n["Relation Name"] ? `on <code>${esc5(n["Relation Name"])}</code>` : "",
      n["Index Name"] ? `using index <code>${esc5(n["Index Name"])}</code>` : "",
      n["Join Type"] && n["Node Type"].includes("Join") || n["Node Type"] === "Nested Loop" ? `${esc5(n["Join Type"])} join` : "",
      n["Sort Key"] ? `by <code>${esc5(n["Sort Key"].join(", "))}</code>` : "",
      n["Group Key"] ? `by <code>${esc5(n["Group Key"].join(", "))}</code>` : ""
    ].filter(Boolean).join(" ");
    const cond = ["Index Cond", "Filter", "Hash Cond", "Merge Cond", "Join Filter", "Recheck Cond"].filter((k) => n[k]).map((k) => `<p class="sq-pn-c"><span>${k === "Index Cond" ? "Index condition" : k === "Filter" ? "Filter" : k}</span><code>${esc5(n[k])}</code></p>`).join("");
    const removed = n["Rows Removed by Filter"] ? `<span class="sq-pn-x">${(n["Rows Removed by Filter"] * loops).toLocaleString("en-US")} rows thrown away by the filter</span>` : "";
    return `<li class="sq-pn"><div class="sq-pn-card" style="--w:${(100 * (ms || 0) / maxMs).toFixed(1)}%">
        <p class="sq-pn-h"><b>${esc5(n["Node Type"])}</b> ${what}</p><p class="sq-pn-s">${esc5(SQL_NODE_SAY[n["Node Type"]] || "")}</p>${cond}
        <p class="sq-pn-m"><span><b class="tnum">${(act * loops).toLocaleString("en-US")}</b> rows out${loops > 1 ? ` (${loops} loops)` : ""}</span><span class="${est && act && (est / act > 10 || act / est > 10) ? "off" : ""}">planner guessed <b class="tnum">${est.toLocaleString("en-US")}</b>${loops > 1 ? " a loop" : ""}</span><span><b class="tnum">${ms != null ? ms.toFixed(3) : "–"}</b> ms</span><span><b class="tnum">${pages}</b> pages</span>${removed}</p></div>
      ${n.Plans ? `<ul class="sq-pt">${n.Plans.map((c) => node(c, depth + 1)).join("")}</ul>` : ""}</li>`;
  };
  return `<div class="sq-plan"><p class="sq-plan-t">PostgreSQL ran this in <b class="tnum">${T.ms.toFixed(3)} ms</b> (planning took ${T.planMs.toFixed(3)} ms) and touched <b class="tnum">${T.pages}</b> page${T.pages === 1 ? "" : "s"} of 8 KB. Read the tree from the bottom up: each step feeds the one above it.</p>
    <ul class="sq-pt root">${node(p.Plan, 0)}</ul>
    <details class="sq-plan-raw"><summary>The plan as PostgreSQL printed it</summary><pre>${esc5(sqlPlanText(p.Plan, 0))}</pre></details></div>`;
}
function sqlPlanText(n, d) {
  const pad = d ? " ".repeat(d * 6 - 4) + "->  " : "";
  let s = `${pad}${n["Node Type"]}${n["Relation Name"] ? " on " + n["Relation Name"] : ""}${n["Index Name"] ? " using " + n["Index Name"] : ""}  (cost=${n["Startup Cost"]}..${n["Total Cost"]} rows=${n["Plan Rows"]} width=${n["Plan Width"]})${n["Actual Rows"] != null ? ` (actual time=${n["Actual Startup Time"]}..${n["Actual Total Time"]} rows=${n["Actual Rows"]} loops=${n["Actual Loops"]})` : ""}
`;
  ["Index Cond", "Filter", "Hash Cond", "Merge Cond", "Join Filter", "Recheck Cond", "Sort Key"].forEach((k) => {
    if (n[k]) s += " ".repeat(d * 6 + 2) + k + ": " + (Array.isArray(n[k]) ? n[k].join(", ") : n[k]) + "\n";
  });
  (n.Plans || []).forEach((c) => s += sqlPlanText(c, d + 1));
  return s;
}
function sqlErDiagram(host, tables) {
  const by = Object.fromEntries(tables.map((t) => [t.name, t])), depth = {};
  const dep = (n, seen) => {
    if (depth[n] != null) return depth[n];
    if (seen.has(n)) return 0;
    seen.add(n);
    const t = by[n];
    const refs = t.fk.map((f) => f.ref).filter((r) => r !== n && by[r]);
    depth[n] = refs.length ? 1 + Math.max(...refs.map((r) => dep(r, seen))) : 0;
    return depth[n];
  };
  tables.forEach((t) => dep(t.name, /* @__PURE__ */ new Set()));
  const cols = [];
  tables.forEach((t) => (cols[depth[t.name]] = cols[depth[t.name]] || []).push(t));
  host.innerHTML = `<p class="sq-er-t">Each line is a foreign key: it starts at the column that refers and ends at the key it refers to. Tables on the left are referred to; tables to the right refer to them.</p>
    <div class="sq-er-c"><svg class="sq-er-w" aria-hidden="true"></svg>${cols.map((c) => `<div class="sq-er-col">${c.map((t) => `<div class="sq-er-tb" data-ert="${esc5(t.name)}"><p class="sq-er-h">${esc5(t.name)}<span class="tnum">${t.rows.toLocaleString("en-US")}</span></p><ul>${t.cols.map((cl) => {
    const pk = t.pk.includes(cl.name), fk = t.fk.some((f) => f.cols.includes(cl.name));
    return `<li data-erc="${esc5(cl.name)}">${pk ? '<i class="sq-k pk">PK</i>' : ""}${fk ? '<i class="sq-k fk">FK</i>' : ""}<span>${esc5(cl.name)}</span><small>${esc5(cl.type)}</small></li>`;
  }).join("")}</ul></div>`).join("")}</div>`).join("")}</div>`;
  const draw = () => {
    const wrap = host.querySelector(".sq-er-c"), svg = host.querySelector(".sq-er-w");
    if (!wrap) return;
    const R = wrap.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${R.width} ${R.height}`);
    svg.style.width = R.width + "px";
    svg.style.height = R.height + "px";
    let s = "";
    tables.forEach((t) => t.fk.forEach((f) => {
      const a = host.querySelector(`[data-ert="${CSS.escape(t.name)}"] [data-erc="${CSS.escape(f.cols[0])}"]`), b = host.querySelector(`[data-ert="${CSS.escape(f.ref)}"] [data-erc="${CSS.escape(f.refcols[0])}"]`);
      if (!a || !b) return;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const self = f.ref === t.name, ax = (self || ra.left > rb.left ? ra.left : ra.right) - R.left, ay = ra.top + ra.height / 2 - R.top;
      const bx = (self ? rb.left : rb.left < ra.left ? rb.right : rb.left) - R.left, by_ = rb.top + rb.height / 2 - R.top;
      const bend = self ? -44 : (bx - ax) / 2;
      s += `<path d="M${ax} ${ay} C${ax + (self ? bend : -bend)} ${ay} ${bx + (self ? bend : bend)} ${by_} ${bx} ${by_}"/><circle cx="${bx}" cy="${by_}" r="3"/>`;
    }));
    svg.innerHTML = s;
  };
  requestAnimationFrame(draw);
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(draw);
    ro.observe(host);
  }
}

// src/js/41-sql-db.js
var SQL_VENDOR = "assets/vendor/pglite-0.6.2/";
var sqlEng = { lib: null, play: null, lab: null, labQ: Promise.resolve(), labBusy: 0, open: {}, labImg: null, labGlobals: null };
async function sqlRelease(which) {
  const db = sqlEng.open[which];
  if (!db) return;
  if (which === "lab" && sqlEng.labBusy) return;
  if (which === "play" && db.isInTransaction && db.isInTransaction()) return;
  sqlEng[which] = null;
  delete sqlEng.open[which];
  if (which === "play" && typeof sp !== "undefined" && sp.db === db) sp.db = null;
  if (which === "lab" && !sqlEng.labImg) await sqlLabSnapshot(db);
  try {
    await db.close();
  } catch (e) {
    console.warn("Could not close the database engine:", e && e.message);
  }
}
var SQL_GLOBALS = `SELECT (SELECT count(*) FROM pg_roles) AS r, (SELECT count(*) FROM pg_database) AS d, (SELECT count(*) FROM pg_db_role_setting) AS s, (SELECT count(*) FROM pg_file_settings WHERE sourcefile LIKE '%auto.conf') AS a`;
async function sqlLabSnapshot(db) {
  try {
    if (db.isInTransaction && db.isInTransaction()) return;
    const now = JSON.stringify((await db.query(SQL_GLOBALS)).rows[0]);
    if (now !== sqlEng.labGlobals) return;
    await sqlWipe(db);
    const tar = await db.dumpDataDir("none");
    sqlEng.labImg = tar;
    if (typeof CompressionStream === "function") new Response(tar.stream().pipeThrough(new CompressionStream("gzip"))).blob().then((gz) => {
      if (sqlEng.labImg === tar) sqlEng.labImg = gz;
    }, () => {
    });
  } catch (e) {
    sqlEng.labImg = null;
  }
}
async function sqlWipe(db) {
  await db.exec(`DISCARD TEMP; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; RESET ALL; SET search_path TO public;`);
  await db.exec(`DO $$ DECLARE s text; BEGIN FOR s IN SELECT nspname FROM pg_namespace WHERE nspname NOT LIKE 'pg\\_%' AND nspname NOT IN ('information_schema', 'public') LOOP EXECUTE format('DROP SCHEMA %I CASCADE', s); END LOOP; END $$;`);
}
var sqlServed = /* @__PURE__ */ new Map();
function sqlServe(url, bytes) {
  if (!sqlServed.size) {
    const real = window.fetch;
    window.fetch = function(input, init) {
      const b = sqlServed.get(typeof input === "string" ? input : input && input.url || String(input));
      if (!b) return real.apply(this, arguments);
      const packed = new Uint8Array(b, 0, 2), gz = packed[0] === 31 && packed[1] === 139;
      return Promise.resolve(new Response(b.slice(0), { status: 200, headers: gz ? { "Content-Type": "application/gzip" } : { "Content-Type": "application/x-tar", "Content-Encoding": "gzip" } }));
    };
  }
  sqlServed.set(url, bytes);
}
function sqlVendorUrl(f) {
  return new URL(SQL_VENDOR + f, document.baseURI).href;
}
function sqlLib() {
  const bytes = (f) => lrBytes(SQL_VENDOR + f);
  if (!sqlEng.lib) sqlEng.lib = Promise.all([
    lrImport(SQL_VENDOR + "index.js"),
    lrImport(SQL_VENDOR + "contrib/pageinspect.js"),
    bytes("pglite.wasm").then((b) => WebAssembly.compile(b)),
    bytes("initdb.wasm").then((b) => WebAssembly.compile(b)),
    bytes("pglite.data"),
    bytes("pageinspect.tar.gz")
  ]).then(([m, pi, wasm, initdb, data, ext]) => {
    sqlServe(sqlVendorUrl("pageinspect.tar.gz"), ext);
    return {
      PGlite: m.PGlite,
      wasm,
      initdb,
      data: new Blob([data]),
      pageinspect: { ...pi.pageinspect, setup: async () => ({ bundlePath: new URL(sqlVendorUrl("pageinspect.tar.gz")) }) }
    };
  }).catch((e) => {
    sqlEng.lib = null;
    throw new Error("The database engine could not be downloaded (" + (e && e.message || e) + "). Check your connection and try again.");
  });
  return sqlEng.lib;
}
async function sqlCreate(dataDir, image) {
  const { PGlite, pageinspect, wasm, initdb, data } = await sqlLib();
  const opts = { extensions: { pageinspect }, pgliteWasmModule: wasm, initdbWasmModule: initdb, fsBundle: data };
  const db = await PGlite.create(dataDir ? { dataDir, ...opts } : image ? { ...opts, loadDataDir: image } : opts);
  await db.exec("CREATE EXTENSION IF NOT EXISTS pageinspect");
  return db;
}
function sqlErr(e) {
  return {
    message: e && e.message || String(e),
    detail: e && e.detail || "",
    hint: e && e.hint || "",
    code: e && e.code || "",
    position: e && e.position ? +e.position : 0
  };
}
function sqlSplit(src) {
  const out = [];
  let i = 0, start = 0, n = src.length;
  const push = (end) => {
    const t = src.slice(start, end);
    if (t.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, "").trim()) out.push({ sql: t.trim(), at: start + t.length - t.trimStart().length });
  };
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === "-" && d === "-") {
      const e = src.indexOf("\n", i);
      i = e < 0 ? n : e + 1;
      continue;
    }
    if (c === "/" && d === "*") {
      const e = src.indexOf("*/", i + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n) {
        if (src[j] === c) {
          if (src[j + 1] === c) {
            j += 2;
            continue;
          }
          break;
        }
        j++;
      }
      i = j + 1;
      continue;
    }
    if (c === "$") {
      const m = /^\$[A-Za-z_]*\$/.exec(src.slice(i));
      if (m) {
        const e = src.indexOf(m[0], i + m[0].length);
        i = e < 0 ? n : e + m[0].length;
        continue;
      }
    }
    if (c === ";") {
      push(i);
      start = i + 1;
    }
    i++;
  }
  push(n);
  return out;
}
async function sqlRunScript(db, src) {
  const out = [];
  for (const st of sqlSplit(src)) {
    const t0 = performance.now();
    try {
      const r = await db.query(st.sql, [], { rowMode: "array" });
      out.push({
        sql: st.sql,
        at: st.at,
        ms: performance.now() - t0,
        fields: (r.fields || []).map((f) => ({ name: f.name, type: f.dataTypeID })),
        rows: r.rows || [],
        affected: r.affectedRows,
        cmd: sqlCommand(st.sql)
      });
    } catch (e) {
      out.push({ sql: st.sql, at: st.at, ms: performance.now() - t0, err: sqlErr(e) });
      break;
    }
  }
  return out;
}
function sqlCommand(s) {
  const m = /^\s*(?:\(\s*)*(\w+)(?:\s+(\w+))?/i.exec(s.replace(/^(\s*(--[^\n]*\n|\/\*[\s\S]*?\*\/))*/, ""));
  if (!m) return "";
  const a = m[1].toUpperCase(), b = (m[2] || "").toUpperCase();
  return ["CREATE", "DROP", "ALTER"].includes(a) && b ? a + " " + b : a;
}
function sqlPlayDb() {
  if (!sqlEng.play) sqlEng.play = (async () => {
    await sqlRelease("lab");
    let db;
    try {
      db = await sqlCreate("idb://learnersroom-sql-playground");
    } catch (e) {
      console.warn("IndexedDB storage is not available, so the Playground keeps its tables only until the page closes:", e && e.message);
      db = await sqlCreate();
      db.lrMemoryOnly = true;
    }
    for (const d of SQL_DATASETS) await sqlEnsureDataset(db, d.id);
    sqlEng.open.play = db;
    return db;
  })().catch((e) => {
    sqlEng.play = null;
    throw e;
  });
  return sqlEng.play;
}
async function sqlEnsureDataset(db, id, fresh) {
  const d = SQL_DATASETS.find((x) => x.id === id);
  const has = (await db.query("SELECT 1 FROM pg_namespace WHERE nspname = $1", [id])).rows.length;
  if (has && !fresh) return;
  await db.exec(`DROP SCHEMA IF EXISTS ${id} CASCADE; CREATE SCHEMA ${id}; SET search_path TO ${id}, public;
${d.sql}
RESET search_path;`);
}
function sqlLabDb() {
  if (!sqlEng.lab) sqlEng.lab = (async () => {
    await sqlRelease("play");
    let db = null;
    if (sqlEng.labImg) {
      try {
        db = await sqlCreate(null, sqlEng.labImg);
        db.lrFromImage = true;
      } catch (e) {
        sqlEng.labImg = null;
        console.warn("The saved lab database could not be used; starting a new one:", e && e.message);
      }
    }
    if (!db) {
      db = await sqlCreate();
      sqlEng.labGlobals = JSON.stringify((await db.query(SQL_GLOBALS)).rows[0]);
    }
    sqlEng.open.lab = db;
    return db;
  })().catch((e) => {
    sqlEng.lab = null;
    throw e;
  });
  return sqlEng.lab;
}
function sqlLab(setup, fn) {
  const job = sqlEng.labQ.then(async () => {
    sqlEng.labBusy++;
    try {
      const db = await sqlLabDb();
      if (db.isInTransaction && db.isInTransaction()) await db.exec("ROLLBACK");
      await sqlWipe(db);
      if (setup) await db.exec(setup);
      return await fn(db);
    } finally {
      sqlEng.labBusy--;
    }
  });
  sqlEng.labQ = job.catch(() => {
  });
  return job;
}
function sqlSetupOf(x) {
  const d = x.dataset ? SQL_DATASETS.find((s) => s.id === x.dataset) : null;
  return (d ? d.sql + "\n" : "") + (x.setup || "");
}
async function sqlExplain(db, sql, analyze) {
  const writes = /^\s*(insert|update|delete|merge)\b/i.test(sql);
  const opts = analyze === false ? "FORMAT JSON" : "ANALYZE, BUFFERS, FORMAT JSON";
  const inTx = db.isInTransaction && db.isInTransaction();
  if (writes && !inTx) await db.exec("BEGIN");
  try {
    const r = await db.query(`EXPLAIN (${opts}) ${sql.replace(/;\s*$/, "")}`);
    const v = r.rows[0]["QUERY PLAN"];
    return (typeof v === "string" ? JSON.parse(v) : v)[0];
  } finally {
    if (writes && !inTx) await db.exec("ROLLBACK");
  }
}
function sqlPlanTotals(p) {
  const all = [];
  (function walk(n) {
    all.push(n);
    (n.Plans || []).forEach(walk);
  })(p.Plan);
  const sum = (k) => all.reduce((s, n) => s + (n[k] || 0) * (k.startsWith("Rows Removed") ? n["Actual Loops"] || 1 : 1), 0);
  return {
    ms: p["Execution Time"],
    planMs: p["Planning Time"],
    hit: p.Plan["Shared Hit Blocks"] || 0,
    read: p.Plan["Shared Read Blocks"] || 0,
    pages: (p.Plan["Shared Hit Blocks"] || 0) + (p.Plan["Shared Read Blocks"] || 0),
    rows: p.Plan["Actual Rows"],
    removed: sum("Rows Removed by Filter"),
    cost: p.Plan["Total Cost"],
    nodes: all.map((n) => n["Node Type"])
  };
}
function sqlFmt(v) {
  if (v === null || v === void 0) return null;
  if (v instanceof Date) {
    const iso = v.toISOString();
    return iso.endsWith("T00:00:00.000Z") ? iso.slice(0, 10) : iso.replace("T", " ").replace(/\.000Z$|Z$/, "");
  }
  if (Array.isArray(v)) return "{" + v.map((x) => x === null ? "NULL" : sqlFmt(x)).join(",") + "}";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}
window.LR_SQL = { engines: () => Object.keys(sqlEng.open), labState: () => ({ image: !!sqlEng.labImg, fromImage: !!(sqlEng.open.lab && sqlEng.open.lab.lrFromImage) }), lib: sqlLib, play: sqlPlayDb, lab: sqlLab, run: sqlRunScript, explain: sqlExplain, totals: sqlPlanTotals, split: sqlSplit, ensure: sqlEnsureDataset };

// src/js/45-sql-sims.js
var SQL_SIMS = {};
var sqSay = (authored, auto) => authored ? sqInline4(authored) : auto;
var sqQ = (db, s, p) => db.query(s, p || [], { rowMode: "array" });
var sqIdent = (s) => /^[a-z_][a-z0-9_]*$/.test(s) ? s : '"' + s.replace(/"/g, '""') + '"';
async function sqTables(db) {
  return (await db.query(`SELECT n.nspname AS s, c.relname AS t FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind IN ('r','p') AND n.nspname NOT IN ('pg_catalog','information_schema','pg_toast') AND NOT c.relispartition ORDER BY c.oid`)).rows.map((r) => {
    const temp = /^pg_temp/.test(r.s), bare = r.s === "public" || temp;
    return { s: r.s, t: r.t, temp, q: (bare ? "" : sqIdent(r.s) + ".") + sqIdent(r.t), name: (bare ? "" : r.s + ".") + r.t };
  });
}
async function sqResolve(db, name) {
  const n = name.replace(/"/g, ""), all = await sqTables(db);
  const T = all.find((t) => t.temp && t.t === n) || all.find((t) => t.name === n || t.q === name);
  if (!T) throw new Error(`There is no table called ${name} in this lesson.`);
  return T;
}
async function sqMeta(db, T) {
  const oid = `'${T.q.replace(/'/g, "''")}'::regclass`;
  const cols = (await db.query(`SELECT attname AS n FROM pg_attribute WHERE attrelid = ${oid} AND attnum > 0 AND NOT attisdropped ORDER BY attnum`)).rows.map((r) => r.n);
  const pk = (await db.query(`SELECT a.attname AS n FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey) WHERE i.indrelid = ${oid} AND i.indisprimary ORDER BY array_position(i.indkey, a.attnum)`)).rows.map((r) => r.n);
  const fks = (await db.query(`SELECT (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.conkey) WITH ORDINALITY x(n,o) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.n) AS cols,
      k.confrelid::regclass::text AS ref, (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.confkey) WITH ORDINALITY x(n,o) JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = x.n) AS refcols
    FROM pg_constraint k WHERE k.conrelid = ${oid} AND k.contype = 'f'`)).rows;
  const uq = (await db.query(`SELECT (SELECT array_agg(a.attname) FROM unnest(k.conkey) x(n) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.n) AS cols FROM pg_constraint k WHERE k.conrelid = ${oid} AND k.contype = 'u'`)).rows.map((r) => r.cols);
  return { cols, pk, fks, uq };
}
async function sqSnap(db, T, M) {
  const r = await sqQ(db, `SELECT * FROM ${T.q}${M.pk.length ? " ORDER BY " + M.pk.map(sqIdent).join(", ") : ""}`);
  const seen = {};
  return r.rows.map((v) => {
    let k;
    if (M.pk.length) k = T.name + ":" + M.pk.map((p) => sqlFmt(v[M.cols.indexOf(p)])).join("|");
    else {
      const base = T.name + "~" + v.map(sqlFmt).join("|");
      seen[base] = (seen[base] || 0) + 1;
      k = base + "#" + seen[base];
    }
    return { k, v };
  });
}
async function sqSnapAll(db) {
  const out = [];
  for (const T of await sqTables(db)) {
    const M = await sqMeta(db, T);
    out.push({ T, M, rows: await sqSnap(db, T, M) });
  }
  return out;
}
function sqClauses(sql, words) {
  const s = sql.replace(/;\s*$/, ""), U = s.toUpperCase(), hits = [];
  let depth = 0, quote = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      if (c === quote) quote = "";
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      continue;
    }
    if (c === "-" && s[i + 1] === "-") {
      const e = s.indexOf("\n", i);
      i = e < 0 ? s.length : e;
      continue;
    }
    if (c === "(") {
      depth++;
      continue;
    }
    if (c === ")") {
      depth--;
      continue;
    }
    if (depth || i && /[A-Za-z0-9_]/.test(s[i - 1])) continue;
    for (const w of words) {
      if (U.startsWith(w, i) && !/[A-Za-z0-9_]/.test(s[i + w.length] || "")) {
        hits.push({ w, i });
        i += w.length - 1;
        break;
      }
    }
  }
  const out = {};
  hits.forEach((h, j) => {
    out[h.w] = s.slice(h.i + h.w.length, j + 1 < hits.length ? hits[j + 1].i : s.length).trim();
  });
  out._hits = hits;
  return out;
}
var sqLineOf = (sql, at) => sql.slice(0, at).split("\n").length;
function sqLinesOfClause(sql, word) {
  const cl = sqClauses(sql, [word]);
  const h = cl._hits.find((x) => x.w === word);
  if (!h) return [];
  const start = sqLineOf(sql, h.i), end = sqLineOf(sql, h.i + word.length + (cl[word] || "").length);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
function sqParen(s, i) {
  let depth = 0, q = "";
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) {
      if (c === q) q = "";
      continue;
    }
    if (c === "'" || c === '"') {
      q = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (!depth) return j;
    }
  }
  return -1;
}
function sqSplitList(s) {
  const out = [];
  let depth = 0, q = "", start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = "";
      continue;
    }
    if (c === "'" || c === '"') {
      q = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && !depth) {
      out.push(s.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(s.slice(start).trim());
  return out.filter(Boolean);
}
function sqSubs(txt, outer) {
  const out = [], re = /\(\s*select\b/gi;
  let m;
  while (m = re.exec(txt)) {
    const e = sqParen(txt, m.index);
    if (e < 0) break;
    const sql = txt.slice(m.index + 1, e).trim();
    out.push({ sql, exists: /\bexists\s*$/i.test(txt.slice(0, m.index)), corr: outer.filter(Boolean).some((n) => new RegExp(`(^|[^\\w."])${n}\\.`, "i").test(sql)) });
    re.lastIndex = e + 1;
  }
  return out;
}
var sqPl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
function sqColsIn(expr, cols) {
  const bare = expr.replace(/'(?:[^']|'')*'/g, "");
  return cols.filter((c) => new RegExp('(^|[^A-Za-z0-9_."])' + c + '($|[^A-Za-z0-9_("])', "i").test(bare));
}
SQL_SIMS.script = {
  async build(C, sql) {
    const stmts = sqlSplit(sql);
    if (!stmts.length) throw new Error("Write at least one SQL statement.");
    if (stmts.length > 24) throw new Error("This simulation shows up to 24 statements. Run longer scripts in the Playground.");
    const authored = sql.trim() === C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), async (db) => {
      const steps = [];
      let snaps = await sqSnapAll(db);
      const c = { ok: 0, bad: 0, rows: 0 };
      const view = (snapsNow, o = {}) => {
        const tables = snapsNow.filter((x) => !C.watch || C.watch.includes(x.T.name)).map((x) => {
          const rows = x.rows.map((r) => ({ k: r.k, v: r.v, cls: o.cls && o.cls[r.k] || "", cc: o.cc && o.cc[r.k], tag: o.tag && o.tag[r.k], tagc: o.tagc && o.tagc[r.k] }));
          (o.gone || []).filter((g) => g.T === x.T.name).forEach((g) => rows.splice(Math.min(g.at, rows.length), 0, { k: g.k, v: g.v, cls: "gone", tag: "deleted", tagc: "bad" }));
          (o.ghost || []).filter((g) => g.T === x.T.name).forEach((g) => rows.push({ k: "ghost:" + g.T, v: g.v, cls: "ghost", tag: g.tag, tagc: "bad" }));
          const keys = {};
          x.M.pk.forEach((p) => keys[p] = "pk");
          x.M.fks.forEach((f) => f.cols.forEach((cl) => {
            if (!keys[cl]) keys[cl] = "fk";
          }));
          return sqTbl({ name: x.T.name, cap: `${x.rows.length} row${x.rows.length === 1 ? "" : "s"}`, cols: x.M.cols, keys, rows, cls: o.lit === x.T.name ? "lit" : "" });
        });
        if (o.result) tables.push(sqArrow("result") + sqTbl(o.result));
        const links = C.links ? sqLinkData(snapsNow) : [];
        return sqStage([`<div class="sq-tbls">${tables.join("") || '<p class="sq-none">No tables yet.</p>'}</div>`], { top: o.stmt || "", under: links.length ? `<template class="sq-links" data-links="${esc6(JSON.stringify(links))}"></template>` : "" });
      };
      const say0 = snaps.length ? `The database starts with ${snaps.map((x) => `<code>${esc6(x.T.name)}</code> (${x.rows.length} rows)`).join(", ")}.` : "The database starts empty.";
      steps.push({ view: view(snaps), note: C.intro ? sqInline4(C.intro) : say0, c: { ...c }, label: "" });
      for (let j = 0; j < stmts.length; j++) {
        const st = stmts[j], A = authored[j] || {}, cmd = sqlCommand(st.sql), lines = Array.from({ length: st.sql.split("\n").length }, (_, i) => sqLineOf(sql, st.at) + i);
        const label = st.sql.split("\n")[0].slice(0, 44);
        if (cmd === "UPDATE" || cmd === "DELETE") {
          const m = cmd === "UPDATE" ? /^\s*UPDATE\s+([\w."]+)(?:\s+(?:AS\s+)?\w+)?\s+SET\s+[\s\S]*?$/i.exec(st.sql) : /^\s*DELETE\s+FROM\s+([\w."]+)/i.exec(st.sql);
          const w = sqClauses(st.sql, ["WHERE", "RETURNING"]).WHERE;
          const x = m && snaps.find((s) => s.T.name === m[1].replace(/"/g, "") || s.T.q === m[1]);
          if (x && x.M.pk.length) {
            try {
              const r = await sqQ(db, `SELECT ${x.M.pk.map(sqIdent).join(", ")} FROM ${x.T.q}${w ? " WHERE " + w : ""}`);
              const hit = new Set(r.rows.map((v) => x.T.name + ":" + v.map(sqlFmt).join("|"))), cls = {};
              hit.forEach((k) => cls[k] = "cur");
              steps.push({
                view: view(snaps, { cls, lit: x.T.name, stmt: sqStmtCard(st.sql) }),
                lines,
                label,
                note: sqSay(A.pre, hit.size ? `${w ? `The WHERE test <code>${esc6(w)}</code>` : "With no WHERE, every row"} matches ${hit.size} row${hit.size === 1 ? "" : "s"} of <code>${esc6(x.T.name)}</code>: ${cmd === "UPDATE" ? "these are the rows that will change" : "these are the rows that will go"}.` : `No row of <code>${esc6(x.T.name)}</code> passes <code>${esc6(w)}</code>, so this ${cmd} will touch nothing.`),
                c: { ...c }
              });
            } catch (e) {
            }
          }
        }
        let res = null, err = null;
        try {
          res = await sqQ(db, st.sql);
        } catch (e) {
          err = sqlErr(e);
        }
        const after = await sqSnapAll(db);
        if (A.expect && A.expect === "error" !== !!err) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, PostgreSQL ${err ? "raised: " + err.message : "accepted it"}.`);
        const o = { stmt: "", cls: {}, cc: {}, tag: {}, tagc: {}, gone: [], ghost: [] };
        let changed = 0;
        if (err) {
          c.bad++;
          const m = /^\s*INSERT\s+INTO\s+([\w."]+)\s*(\(([^)]*)\))?\s*VALUES\s*([\s\S]+?)\s*(ON\s+CONFLICT[\s\S]*)?$/i.exec(st.sql);
          const x = m && after.find((s) => s.T.name === m[1].replace(/"/g, ""));
          if (x) {
            try {
              const vals = (await sqQ(db, `SELECT * FROM (VALUES ${m[4]}) AS v`)).rows;
              const names = m[3] ? m[3].split(",").map((s) => s.trim().replace(/"/g, "")) : x.M.cols;
              vals.slice(0, 1).forEach((v) => o.ghost.push({ T: x.T.name, v: x.M.cols.map((cn) => names.includes(cn) ? v[names.indexOf(cn)] : null), tag: sqErrTag(err) }));
            } catch (e2) {
            }
          }
          o.stmt = sqStmtCard(st.sql, { kind: "bad", msg: err.message });
          o.lit = x && x.T.name;
        } else {
          c.ok++;
          after.forEach((x) => {
            const was = snaps.find((s) => s.T.name === x.T.name), old = new Map((was ? was.rows : []).map((r) => [r.k, r]));
            x.rows.forEach((r) => {
              const p = old.get(r.k);
              if (!p) {
                if (was) {
                  o.cls[r.k] = "new";
                  changed++;
                }
              } else {
                const cc = {};
                r.v.forEach((v, i) => {
                  if (sqlFmt(v) !== sqlFmt(p.v[i])) cc[i] = "chg";
                });
                if (Object.keys(cc).length) {
                  o.cc[r.k] = cc;
                  o.cls[r.k] = "upd";
                  changed++;
                }
              }
            });
            if (was) was.rows.forEach((r, i) => {
              if (!x.rows.some((y) => y.k === r.k)) {
                o.gone.push({ T: x.T.name, k: r.k, v: r.v, at: i });
                changed++;
              }
            });
          });
          c.rows += changed;
          const tag = cmd === "SELECT" || cmd === "WITH" ? `${res.rows.length} row${res.rows.length === 1 ? "" : "s"} returned` : /^(INSERT|UPDATE|DELETE)$/.test(cmd) ? `${res.affectedRows} row${res.affectedRows === 1 ? "" : "s"} ${{ INSERT: "inserted", UPDATE: "updated", DELETE: "deleted" }[cmd]}` : cmd === "BEGIN" ? "transaction started" : cmd === "COMMIT" ? "committed" : cmd === "ROLLBACK" ? "rolled back: every change since BEGIN is undone" : cmd.toLowerCase();
          o.stmt = sqStmtCard(st.sql, { kind: "ok", msg: tag });
          if (res.fields && res.fields.length && !/^(INSERT|UPDATE|DELETE)$/.test(cmd)) o.result = { name: "result", cap: `${res.rows.length} row${res.rows.length === 1 ? "" : "s"}`, cols: res.fields.map((f) => f.name), rows: res.rows.slice(0, 40).map((v, i) => ({ k: "res" + j + ":" + i, v })), cls: "res" };
          else if (res.fields && res.fields.length && res.rows.length) o.result = { name: "RETURNING", cap: `${res.rows.length} row${res.rows.length === 1 ? "" : "s"}`, cols: res.fields.map((f) => f.name), rows: res.rows.slice(0, 40).map((v, i) => ({ k: "ret" + j + ":" + i, v })), cls: "res" };
        }
        const auto = err ? `PostgreSQL rejects the statement: <b>${esc6(err.message)}</b>.${err.detail ? " " + esc6(err.detail) : ""} Nothing it would have written is kept.` : cmd === "CREATE TABLE" ? `The table now exists, empty, with its columns and rules.` : changed ? `${changed} row${changed === 1 ? "" : "s"} changed.` : o.result ? `PostgreSQL answers with ${res.rows.length} row${res.rows.length === 1 ? "" : "s"}.` : "Done.";
        steps.push({ view: view(after, o), note: A.say ? sqInline4(A.say) : auto, why: A.why, lines, label, c: { ...c } });
        snaps = after;
      }
      return { steps, counters: [["ok", "Statements accepted"], ["bad", "Statements rejected"], ["rows", "Rows written or removed"]] };
    });
  }
};
function sqErrTag(e) {
  return { "23505": "duplicate key", "23503": "no matching parent row", "23502": "missing a required value", "23514": "breaks a CHECK rule", "22P02": "not a valid value for this type", "22001": "too long for the column", "22003": "number out of range", "22007": "not a valid date or time", "22008": "date out of range" }[e.code] || "rejected";
}
function sqLinkData(snaps) {
  const out = [];
  snaps.forEach((x) => x.M.fks.forEach((f) => {
    const parent = snaps.find((s) => s.T.name === f.ref || s.T.q === f.ref);
    if (!parent) return;
    x.rows.forEach((r) => {
      const vals = f.cols.map((cn) => sqlFmt(r.v[x.M.cols.indexOf(cn)]));
      if (vals.some((v) => v === null)) return;
      const p = parent.rows.find((pr) => f.refcols.every((rc, i) => sqlFmt(pr.v[parent.M.cols.indexOf(rc)]) === vals[i]));
      if (p) out.push({ from: r.k, to: p.k, col: x.M.cols.indexOf(f.cols[0]) });
    });
  }));
  return out;
}
function sqLinkLayout(root) {
  root.querySelectorAll("template.sq-links").forEach((t) => {
    const stage = t.closest(".sq-stage");
    if (!stage) return;
    let svg = stage.querySelector("svg.sq-lk");
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "sq-lk");
      svg.setAttribute("aria-hidden", "true");
      stage.appendChild(svg);
    }
    const B = stage.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${B.width} ${B.height}`);
    svg.style.width = B.width + "px";
    svg.style.height = B.height + "px";
    let links;
    try {
      links = JSON.parse(t.dataset.links);
    } catch (e) {
      return;
    }
    svg.innerHTML = links.map((l) => {
      const a = stage.querySelector(`[data-k="${CSS.escape(l.from)}"]`), b = stage.querySelector(`[data-k="${CSS.escape(l.to)}"]`);
      if (!a || !b) return "";
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), hot = a.classList.contains("new") || b.classList.contains("cur");
      let x1, x2, c1, c2;
      const y1 = ra.top + ra.height / 2 - B.top, y2 = rb.top + rb.height / 2 - B.top;
      if (ra.right <= rb.left - 4) {
        x1 = ra.right;
        x2 = rb.left;
        const m = (x2 - x1) / 2;
        c1 = x1 + m;
        c2 = x2 - m;
      } else if (ra.left >= rb.right + 4) {
        x1 = ra.left;
        x2 = rb.right;
        const m = (x1 - x2) / 2;
        c1 = x1 - m;
        c2 = x2 + m;
      } else {
        const roomL = Math.min(ra.left, rb.left) - B.left, roomR = B.right - Math.max(ra.right, rb.right), out = Math.min(18 + Math.abs(y2 - y1) * 0.18, 60);
        if (roomL > roomR) {
          x1 = ra.left;
          x2 = rb.left;
          const edge = Math.min(x1, x2) - Math.min(out, roomL - 2);
          c1 = c2 = edge;
        } else {
          x1 = ra.right;
          x2 = rb.right;
          const edge = Math.max(x1, x2) + Math.min(out, roomR - 2);
          c1 = c2 = edge;
        }
      }
      x1 -= B.left;
      x2 -= B.left;
      c1 -= B.left;
      c2 -= B.left;
      return `<g class="${hot ? "hot" : ""}"><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${c1.toFixed(1)} ${y1.toFixed(1)} ${c2.toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.5"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.5"/></g>`;
    }).join("");
  });
}
lrOn("morph", (el) => {
  if (el.classList.contains("sq-canvas")) {
    sqLinkLayout(el);
    setTimeout(() => sqLinkLayout(el), 660);
  }
});
var sqLinkRO = typeof ResizeObserver === "function" ? new ResizeObserver((es) => es.forEach((e) => sqLinkLayout(e.target))) : null;
function sqObserve(el) {
  if (sqLinkRO && el) sqLinkRO.observe(el);
}
SQL_SIMS.pipeline = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("This simulation follows one SELECT statement. Run several statements in the Playground.");
    const authored = s === C.sql.trim().replace(/;\s*$/, "") ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), (db) => SQL_SIMS.pipeline.run(db, s, authored));
  },
  async run(db, s, authored) {
    const K = sqClauses(s, ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "LIMIT", "OFFSET", "FETCH", "WINDOW", "UNION", "INTERSECT", "EXCEPT"]);
    if (!K.SELECT || !K.FROM || K._hits[0].w !== "SELECT") throw new Error("This simulation follows a query of the form SELECT … FROM one_table [WHERE …] [ORDER BY …] [LIMIT … OFFSET …].");
    if (K["GROUP BY"] || K.HAVING || K.UNION || K.INTERSECT || K.EXCEPT || K.WINDOW || K.FETCH) throw new Error("GROUP BY, HAVING, UNION and window clauses have their own lessons. This one follows SELECT, WHERE, DISTINCT, ORDER BY, LIMIT and OFFSET on one table.");
    const from = K.FROM.trim();
    if (!/^[A-Za-z_][\w.]*(\s+(AS\s+)?[A-Za-z_]\w*)?$/i.test(from) || /\bjoin\b/i.test(from)) throw new Error("This simulation follows a query on one table. Joins have their own lessons.");
    let list = K.SELECT, distinct = false;
    if (/^distinct\b/i.test(list)) {
      if (/^distinct\s+on\b/i.test(list)) throw new Error("DISTINCT ON is not shown in this simulation; plain DISTINCT is.");
      distinct = true;
      list = list.replace(/^distinct\s+/i, "");
    }
    const where = K.WHERE, order = K["ORDER BY"], limit = K.LIMIT, offset = K.OFFSET;
    {
      let real;
      try {
        real = await sqQ(db, s);
      } catch (e) {
        const x = sqlErr(e);
        throw new Error("PostgreSQL rejected the query: " + x.message + (x.hint ? " Hint: " + x.hint : ""));
      }
      const tname = from.split(/\s+/)[0];
      const T = await sqResolve(db, tname);
      const M = await sqMeta(db, T), alias = from.split(/\s+/).slice(-1)[0];
      const src = await sqQ(db, `SELECT ctid::text, * FROM ${T.q} ${alias !== tname ? alias : ""} ORDER BY ctid`);
      const keyOf = (v) => M.pk.length ? "r:" + M.pk.map((p) => sqlFmt(v[1 + M.cols.indexOf(p)])).join("|") : "r:" + v[0];
      const rows = src.rows.map((v) => ({ k: keyOf(v), ctid: v[0], v: v.slice(1) }));
      const keyExpr = M.pk.length ? M.pk.map((p) => `${alias}.${sqIdent(p)}::text`).join(` || '|' || `) : `${alias}.ctid::text`;
      const keyFrom = M.pk.length ? (r) => "r:" + r : (r) => "r:" + r;
      const steps = [], c = { read: 0, kept: 0, out: 0 };
      const order_ = [["from", true], ["where", !!where], ["select", true], ["distinct", distinct], ["order", !!order], ["limit", !!(limit || offset)]];
      const side = (cur2) => `<ol class="sq-ord">${SQ_ORDER.filter(([k]) => order_.some((o) => o[0] === k && o[1])).map(([k, t]) => `<li class="${k === cur2 ? "on" : ""}">${t}</li>`).join("")}</ol><p class="sq-ord-n">The order PostgreSQL works through a SELECT. It is not the order the clauses are written in.</p>`;
      const head = M.cols;
      const srcTbl = (cls, tag, tagc, gone) => sqTbl({
        name: T.name,
        cap: `${rows.length} rows, in storage order`,
        cols: head,
        keys: Object.fromEntries(M.pk.map((p) => [p, "pk"])),
        rows: rows.filter((r) => !(gone && gone.has(r.k))).map((r) => ({ k: r.k, v: r.v, cls: cls[r.k] || "", tag: tag[r.k], tagc: tagc[r.k] })),
        cls: "src"
      });
      const L = (w) => sqLinesOfClause(s, w);
      steps.push({
        view: sqStage([srcTbl({}, {}, {}), sqArrow(), sqTbl({ name: "result", cols: head, rows: [], cls: "res", empty: "nothing yet" })]),
        lines: L("FROM"),
        side: side("from"),
        label: "FROM",
        note: sqSay(authored.from, `<b>FROM ${T.name}</b>: PostgreSQL starts from every row of the table, ${rows.length} of them, in the order they sit on disk.`),
        c: { read: rows.length, kept: 0, out: 0 }
      });
      c.read = rows.length;
      let kept = rows.slice();
      const subs = where ? sqSubs(where, [alias, tname]) : [];
      for (const sq2 of subs.filter((x) => !x.corr)) {
        const r = await sqQ(db, sq2.sql), n = r.rows.length, one = n === 1 && r.fields.length === 1;
        steps.push({
          view: sqStage([srcTbl({}, {}, {}), sqArrow("inner query"), sqTbl({ name: "inner query (runs once)", cap: n > 12 ? `first 12 of ${n} rows` : sqPl(n, "row"), cols: r.fields.map((f) => f.name), rows: r.rows.slice(0, 12).map((v, i) => ({ k: "iq:" + i, v, cls: "new" })), cls: "res", empty: "no rows" })]),
          lines: L("WHERE"),
          side: side("where"),
          label: "inner query",
          c: { ...c },
          note: sqSay(authored.inner, `The query in brackets does not depend on the outer row, so PostgreSQL runs it <b>once</b>. It returns ${one ? `<b>${esc6(sqlFmt(r.rows[0][0]) ?? "NULL")}</b>` : sqPl(n, "row")}. Every row is then tested against that answer.`),
          why: authored.inner_why
        });
      }
      let perRow = null, inCols = [];
      const corr = subs.find((x) => x.corr);
      if (corr) {
        const pr = await sqQ(db, `SELECT ${keyExpr}, (SELECT json_agg(__s) FROM (${corr.sql}) __s)::text FROM ${T.q} ${alias !== tname ? alias : ""}`);
        perRow = new Map(pr.rows.map((v) => [keyFrom(v[0]), v[1] ? JSON.parse(v[1]) : []]));
        for (const a of perRow.values()) if (a.length) {
          inCols = Object.keys(a[0]);
          break;
        }
        if (!inCols.length) inCols = ["result"];
      }
      if (where) {
        const t = await sqQ(db, `SELECT ${keyExpr}, (${where}) IS TRUE, (${where}) IS NULL FROM ${T.q} ${alias !== tname ? alias : ""}`);
        const verdict = new Map(t.rows.map((v) => [keyFrom(v[0]), v[1] ? "true" : v[2] ? "unknown" : "false"]));
        const used = sqColsIn(where, M.cols);
        const moved = [], cls = {}, tag = {}, tagc = {}, gone = /* @__PURE__ */ new Set();
        rows.forEach((r, i) => {
          const vd = verdict.get(r.k), vals = used.map((cn) => `${cn} = ${sqlFmt(r.v[M.cols.indexOf(cn)]) ?? "NULL"}`).join(", ");
          if (vd === "true") {
            moved.push(r);
            gone.add(r.k);
          } else {
            cls[r.k] = "fail";
            tag[r.k] = vd === "unknown" ? "unknown: dropped" : "false";
            tagc[r.k] = vd === "unknown" ? "warn" : "bad";
          }
          c.kept = moved.length;
          const curTag = { ...tag }, curTagc = { ...tagc };
          const res = moved.map((m) => ({ k: m.k, v: m.v, cls: m === r ? "new" : "", tag: m === r ? "true" : "", tagc: "good" }));
          let inner = "", inSay = "";
          if (perRow) {
            const a = perRow.get(r.k) || [], one = a.length === 1 && inCols.length === 1;
            inner = sqTbl({ name: "inner query for this row", cap: sqPl(a.length, "row"), cols: inCols, rows: a.slice(0, 8).map((o, j) => ({ k: "ir:" + j, v: inCols.map((cn) => o[cn]), cls: "upd" })), empty: "no rows" }) + sqArrow("WHERE");
            inSay = corr.exists ? `For this row the inner query finds <b>${a.length ? sqPl(a.length, "row") : "no rows"}</b>, so EXISTS is ${a.length ? "TRUE" : "FALSE"}. ` : `For this row the inner query returns ${one ? `<b>${esc6(sqlFmt(a[0][inCols[0]]) ?? "NULL")}</b>` : a.length ? sqPl(a.length, "row") : "<b>no rows</b>"}. `;
          }
          steps.push({
            view: sqStage([srcTbl({ ...cls, [r.k]: vd === "true" ? "" : "fail cur" }, curTag, curTagc, gone), perRow ? sqArrow("inner query") + inner : sqArrow("WHERE"), sqTbl({ name: "kept by WHERE", cap: `${moved.length} of ${i + 1} tested`, cols: head, rows: res, cls: "res", empty: "nothing yet" })]),
            lines: L("WHERE"),
            side: side("where"),
            label: "WHERE " + where.slice(0, 30),
            c: { ...c },
            note: i === 0 && authored.where ? sqInline4(authored.where) : perRow ? `Row ${i + 1}: ${inSay}So the test is <b>${vd === "true" ? "TRUE" : vd === "unknown" ? "UNKNOWN" : "FALSE"}</b> and the row ${vd === "true" ? "moves into the result" : "stays behind"}.` : vd === "true" ? `Row ${i + 1}: ${vals ? `<code>${esc6(vals)}</code>, so ` : ""}<code>${esc6(where)}</code> is <b>TRUE</b>. The row moves into the result.` : vd === "unknown" ? `Row ${i + 1}: ${vals ? `<code>${esc6(vals)}</code>. ` : ""}Comparing with NULL gives <b>UNKNOWN</b>, not TRUE, so WHERE drops this row.` : `Row ${i + 1}: ${vals ? `<code>${esc6(vals)}</code>, so ` : ""}<code>${esc6(where)}</code> is <b>FALSE</b>. The row stays behind.`,
            why: i === 0 ? authored.where_why : ""
          });
        });
        kept = moved;
      } else c.kept = rows.length;
      const proj = await sqQ(db, `SELECT ${keyExpr} AS __k, ${list} FROM ${T.q} ${alias !== tname ? alias : ""}${where ? " WHERE " + where : ""}`);
      const pcols = proj.fields.slice(1).map((f) => f.name), pv = new Map(proj.rows.map((v) => [keyFrom(v[0]), v.slice(1)]));
      let cur = kept.map((r) => ({ k: r.k, v: pv.get(r.k) }));
      const resTbl = (rs, o = {}) => sqTbl({ name: o.name || "result", cap: o.cap || `${rs.length} row${rs.length === 1 ? "" : "s"}`, cols: pcols, rows: rs, cls: "res" });
      if (list.trim() !== "*" || pcols.length !== head.length) {
        steps.push({
          view: sqStage([srcTbl(Object.fromEntries(rows.map((r) => [r.k, "fail"])), {}, {}, new Set(kept.map((r) => r.k))), sqArrow("SELECT"), resTbl(cur.map((r) => ({ ...r, cls: "upd" })))]),
          lines: L("SELECT"),
          side: side("select"),
          label: "SELECT " + list.slice(0, 30),
          c: { ...c },
          note: sqSay(authored.select, `<b>SELECT ${esc6(list)}</b>: only now does PostgreSQL work out the columns you asked for, for the ${cur.length === 1 ? "one row that is" : cur.length + " rows that are"} left.`)
        });
      }
      if (distinct) {
        const seen = /* @__PURE__ */ new Map(), cls = {}, tag = {};
        cur.forEach((r) => {
          const key = r.v.map(sqlFmt).join("");
          if (seen.has(key)) {
            cls[r.k] = "dup";
            tag[r.k] = "same as an earlier row";
          } else seen.set(key, r.k);
        });
        const dups = Object.keys(cls).length;
        steps.push({
          view: sqStage([resTbl(cur.map((r) => ({ ...r, cls: cls[r.k] || "", tag: tag[r.k], tagc: "warn" })))]),
          lines: L("SELECT"),
          side: side("distinct"),
          label: "DISTINCT",
          c: { ...c },
          note: sqSay(authored.distinct, dups ? `<b>DISTINCT</b> compares whole result rows. ${dups} row${dups === 1 ? " is" : "s are"} an exact copy of a row already kept.` : `<b>DISTINCT</b> compares whole result rows. No two are the same here, so nothing is removed.`)
        });
        cur = cur.filter((r) => !cls[r.k]).map((r) => ({ k: "d:" + r.v.map(sqlFmt).join("|"), v: r.v, from: r.k }));
        if (dups) steps.push({ view: sqStage([resTbl(cur)]), lines: L("SELECT"), side: side("distinct"), label: "", c: { ...c, out: cur.length }, note: `The copies are gone: ${cur.length} different row${cur.length === 1 ? "" : "s"} remain.` });
      }
      let final = cur;
      if (order || limit || offset) {
        const kq = distinct ? null : await sqQ(db, `SELECT ${list}, ${keyExpr} AS __k FROM ${T.q} ${alias !== tname ? alias : ""}${where ? " WHERE " + where : ""}${order ? " ORDER BY " + order : ""}`);
        const byKey = new Map(cur.map((r) => [r.k, r]));
        let ordered;
        if (distinct) {
          const all = await sqQ(db, `SELECT DISTINCT ${list} FROM ${T.q} ${alias !== tname ? alias : ""}${where ? " WHERE " + where : ""}${order ? " ORDER BY " + order : ""}`);
          ordered = all.rows.map((v) => byKey.get("d:" + v.map(sqlFmt).join("|")) || cur.find((r) => r.v.map(sqlFmt).join("|") === v.map(sqlFmt).join("|")));
        } else ordered = kq.rows.map((v) => byKey.get(keyFrom(v[v.length - 1])));
        if (order) {
          const used = sqColsIn(order, [.../* @__PURE__ */ new Set([...M.cols, ...pcols])]);
          const full = new Map(rows.map((r) => [r.k, r]));
          const tg = (r) => {
            const base = full.get(r.from || r.k);
            return used.map((cn) => {
              const i = M.cols.indexOf(cn), j = pcols.indexOf(cn);
              const v = j >= 0 ? r.v[j] : base && i >= 0 ? base.v[i] : void 0;
              return v === void 0 ? "" : `${cn} ${sqlFmt(v) ?? "NULL"}`;
            }).filter(Boolean).join(", ");
          };
          steps.push({
            view: sqStage([resTbl(ordered.map((r) => ({ ...r, tag: tg(r), tagc: "" })))]),
            lines: L("ORDER BY"),
            side: side("order"),
            label: "ORDER BY " + order.slice(0, 28),
            c: { ...c, out: ordered.length },
            note: sqSay(authored.order, `<b>ORDER BY ${esc6(order)}</b>: the rows slide into order. Without ORDER BY, SQL promises no order at all.`)
          });
        }
        if (limit || offset) {
          const off = offset ? +(await sqQ(db, `SELECT (${offset})::bigint`)).rows[0][0] : 0;
          const lim = limit && !/^all$/i.test(limit) ? +(await sqQ(db, `SELECT (${limit})::bigint`)).rows[0][0] : Infinity;
          const tagged = ordered.map((r, i) => ({ ...r, cls: i < off ? "fail" : i < off + lim ? "cur" : "fail", tag: i < off ? "skipped by OFFSET" : i < off + lim ? `kept (${i - off + 1})` : "past the LIMIT", tagc: i < off || i >= off + lim ? "bad" : "good" }));
          steps.push({
            view: sqStage([resTbl(tagged)]),
            lines: [...L("LIMIT"), ...L("OFFSET")],
            side: side("limit"),
            label: (limit ? "LIMIT " + limit : "") + (offset ? " OFFSET " + offset : ""),
            c: { ...c },
            note: sqSay(authored.limit, `<b>${offset ? `OFFSET ${off}` : ""}${offset && limit ? " and " : ""}${limit ? `LIMIT ${limit}` : ""}</b>: ${off ? `skip the first ${off} row${off === 1 ? "" : "s"}, ` : ""}${lim < Infinity ? `then keep at most ${lim}` : "then keep the rest"}. They count rows of the sorted result, so they only make sense after ORDER BY.`)
          });
          final = ordered.slice(off, off + lim);
        } else final = ordered;
      }
      const fmt = (r) => r.map(sqlFmt).join(""), want = real.rows.map(fmt), got = final.map((r) => fmt(r.v));
      const ok = order ? want.join("\n") === got.join("\n") || want.slice().sort().join("\n") === got.slice().sort().join("\n") : want.slice().sort().join("\n") === got.slice().sort().join("\n");
      if (!ok) throw new Error("The simulation could not follow this query exactly. It still runs: try it in the Playground.");
      c.out = final.length;
      steps.push({
        view: sqStage([resTbl(final.map((r) => ({ k: r.k, v: r.v, cls: "done" })), { name: "result", cap: `${final.length} row${final.length === 1 ? "" : "s"} returned` })]),
        lines: [],
        side: side(""),
        label: "result",
        c: { ...c },
        note: sqSay(authored.done, `That is the answer PostgreSQL returns: ${final.length} row${final.length === 1 ? "" : "s"}.`)
      });
      return { steps, counters: [["read", "Rows read from the table"], ["kept", "Rows that passed WHERE"], ["out", "Rows in the result"]], sideTitle: "What the database did" };
    }
  }
};
var SQ_PARTS = [
  ["client", "Your app", "sends SQL text"],
  ["parser", "Parser", "checks the grammar"],
  ["analyzer", "Analyzer", "looks up tables and columns"],
  ["planner", "Planner", "chooses a plan"],
  ["executor", "Executor", "runs the plan"],
  ["buffers", "Buffer cache", "pages kept in memory"],
  ["pages", "Data pages", "8 KB blocks on disk"],
  ["wal", "Write-ahead log", "changes, written first"]
];
SQL_SIMS.arch = {
  async build(C, sql) {
    const s = sql.trim().replace(/;\s*$/, "");
    if (sqlSplit(s).length !== 1) throw new Error("This simulation follows one statement through the server. Write one statement.");
    return sqlLab(sqlSetupOf(C), async (db) => {
      const steps = [], c = { pages: 0, rows: 0, wal: 0 };
      const writes = /^\s*(insert|update|delete)\b/i.test(s);
      const scene = (at, o = {}) => `<div class="sq-arch">${SQ_PARTS.filter((p) => p[0] !== "wal" || writes).map(([k, t, d]) => `<div class="sq-ap ${k === at ? "on" : ""} ${o.done && o.done.includes(k) ? "done" : ""} ${o.bad === k ? "bad" : ""}" data-ap="${k}"><b>${t}</b><span>${d}</span>${k === at ? `<i class="sq-pkt" data-k="pkt">${esc6(o.pkt || "SQL")}</i>` : ""}${o.info && o.info[k] ? `<em>${o.info[k]}</em>` : ""}</div>`).join("")}</div>${o.under || ""}`;
      const done = [];
      const push = (at, note, o = {}) => {
        steps.push({ view: scene(at, { ...o, done: [...done] }), note, label: o.label || "", c: { ...c }, lines: [1] });
        if (!o.bad) done.push(at);
      };
      push("client", sqSay(C.say && C.say.client, "Your app sends the statement to the database server as plain text. Nothing has been read or changed yet."), { pkt: s.split(/\s+/)[0].toUpperCase() });
      let plan;
      try {
        plan = await sqlExplain(db, s, false);
      } catch (e) {
        const x = sqlErr(e), stage = x.code === "42601" ? "parser" : "analyzer";
        if (stage === "analyzer") push("parser", "The parser reads the text and finds the grammar is fine.", { pkt: "tree" });
        push(stage, `The ${stage} stops here: <b>${esc6(x.message)}</b>. Nothing runs, nothing is read.`, { bad: stage, pkt: "error" });
        return { steps, counters: [["pages", "Pages touched"], ["rows", "Rows returned or changed"], ["wal", "WAL bytes written"]] };
      }
      push("parser", "The parser checks the grammar and turns the text into a tree of parts: which statement, which tables, which conditions.", { pkt: "tree", label: "parse" });
      push("analyzer", "The analyzer looks up every table and column name in the catalog and checks the types fit.", { pkt: "checked", label: "analyse" });
      const top = plan.Plan, nodes = [];
      (function w(n) {
        nodes.push(n["Node Type"] + (n["Relation Name"] ? " on " + n["Relation Name"] : "") + (n["Index Name"] ? " using " + n["Index Name"] : ""));
        (n.Plans || []).forEach(w);
      })(top);
      push("planner", `The planner weighs the ways it could run this and picks the cheapest it can see: <b>${esc6(nodes.join(", then "))}</b>, estimated cost ${top["Total Cost"]}.`, { pkt: "plan", label: "plan", info: { planner: esc6(top["Node Type"]) } });
      const lsn0 = (await sqQ(db, "SELECT pg_current_wal_lsn()")).rows[0][0];
      const real = await sqlExplain(db, s, true);
      const T = sqlPlanTotals(real);
      c.pages = T.pages;
      c.rows = writes ? real.Plan.Plans && real.Plan.Plans[0] ? real.Plan.Plans[0]["Actual Rows"] : real.Plan["Actual Rows"] : T.rows;
      push("executor", `The executor runs the plan step by step and produces ${c.rows} row${c.rows === 1 ? "" : "s"} in ${T.ms.toFixed(3)} ms.`, { pkt: `${c.rows} rows`, label: "execute" });
      push("buffers", `Every row lives on an 8 KB page. The executor asks the buffer cache for pages: it touched <b>${T.pages}</b> page${T.pages === 1 ? "" : "s"}, ${T.hit} already in memory${T.read ? ` and ${T.read} read from storage` : ""}.`, { pkt: `${T.pages} pages`, label: "buffers", info: { buffers: `${T.hit} hit · ${T.read} read` } });
      const tbl = real.Plan["Relation Name"] || (real.Plan.Plans || [])[0] && real.Plan.Plans[0]["Relation Name"];
      let pagesInfo = "", strip = "";
      if (tbl && !writes) {
        try {
          const w = sqClauses(s, ["WHERE", "ORDER BY", "LIMIT", "GROUP BY"]).WHERE;
          const r = await sqQ(db, `SELECT ctid::text FROM ${sqIdent(tbl)}${w ? " WHERE " + w : ""} LIMIT 200`);
          const n = +(await sqQ(db, `SELECT (pg_relation_size('${tbl}') / 8192)::int`)).rows[0][0];
          const hit = new Set(r.rows.map((v) => +v[0].slice(1).split(",")[0]));
          pagesInfo = r.rows.length ? `${r.rows.slice(0, 4).map((v) => v[0]).join(" ")}${r.rows.length > 4 ? " …" : ""}` : "";
          strip = `<div class="sq-pages" role="img" aria-label="${n} pages of ${esc6(tbl)}, ${hit.size} holding matching rows"><p>${esc6(tbl)}: ${n} page${n === 1 ? "" : "s"} of 8 KB</p><div>${Array.from({ length: Math.min(n, 120) }, (_, i) => `<i class="${hit.has(i) ? "hit" : ""}" title="page ${i}"></i>`).join("")}</div></div>`;
        } catch (e) {
          pagesInfo = "";
        }
      }
      push("pages", `The pages themselves sit in the table's file. ${pagesInfo ? `The matching rows are at <code>${esc6(pagesInfo)}</code>: each position is (page number, slot on that page). The lit squares below are the pages that hold them.` : "A table is a list of these pages."}`, { pkt: "page", label: "pages", under: strip });
      if (writes) {
        await db.exec(s);
        const lsn1 = (await sqQ(db, "SELECT pg_current_wal_lsn()")).rows[0][0];
        c.wal = +(await sqQ(db, `SELECT pg_wal_lsn_diff('${lsn1}', '${lsn0}')::bigint`)).rows[0][0];
        push("wal", `Before a changed page may be written back, the change is recorded in the write-ahead log: this statement added <b>${c.wal.toLocaleString("en-US")} bytes</b> of WAL. After a crash, the log is replayed so nothing committed is lost.`, { pkt: `${c.wal} B`, label: "WAL", info: { wal: `${lsn0} → ${lsn1}` } });
      }
      push("client", writes ? `The server answers <b>${sqlCommand(s)} ${c.rows}</b>: the change is done.` : `The rows travel back to your app: ${c.rows} row${c.rows === 1 ? "" : "s"}.`, { pkt: writes ? "done" : `${c.rows} rows`, label: "reply" });
      return { steps, counters: [["pages", "Pages touched"], ["rows", "Rows returned or changed"], ["wal", "WAL bytes written"]] };
    });
  }
};

export {
  SQL_DATASETS,
  SQL_LEVELS,
  SQL_RUN_AT,
  SQL_SIMS,
  sqSay,
  sqQ,
  sqIdent,
  sqTables,
  sqResolve,
  sqMeta,
  sqSnap,
  sqSnapAll,
  sqClauses,
  sqLineOf,
  sqLinesOfClause,
  sqParen,
  sqSplitList,
  sqSubs,
  sqPl,
  sqColsIn,
  sqErrTag,
  sqLinkData,
  sqLinkLayout,
  sqLinkRO,
  sqObserve,
  SQ_PARTS,
  SQL_RUNS,
  lrSqlRuns,
  sqRecorded,
  SQ_GUIDE,
  sqx,
  sqlLessonStop,
  sqlRenderLesson,
  sqFocus,
  sqGuide,
  sqQuiz,
  sqTbl,
  sqArrow,
  sqStage,
  sqStmtCard,
  SQ_ORDER,
  sqPlayer,
  SQ_KW,
  sqHl,
  sqp,
  SQP_LV,
  sqpById,
  sqpState,
  sqpSave,
  sqpNum,
  sqlPracticeRoute,
  sqlPracticeOpen,
  sqlPracticeList,
  sqpPage,
  sqlPracticeWire,
  sqpSetup,
  sqpRunOn,
  sqpCell,
  sqpRowKey,
  sqpCompare,
  sqpRun,
  sqpGrid,
  sqpOutHtml,
  sqi,
  SQI_LV,
  SQI_RATES,
  sqiState,
  sqiSave,
  sqlTryCode,
  sqiSee,
  sqlInterviewList,
  sqiCard,
  sqlInterviewWire,
  sq,
  SQL_ORDER,
  sqP,
  sqSave,
  sqDone,
  sqLevelOf,
  sqTabs,
  sqStop,
  renderSql,
  sqWireTabs,
  sqGo,
  sqOpen,
  sqNext,
  sqRows,
  sqHero,
  sqIndex,
  sqWireIndex,
  sqlKb,
  sp,
  SP_SNIP,
  SP_TYPES,
  SP_NUM,
  spHist,
  spEdKey,
  spStarter,
  sqlPlayground,
  spBoot,
  spState,
  spSchema,
  spTables,
  spSelected,
  spRun,
  spComparePlans,
  spSameRows,
  spCurrent,
  spExplain,
  spShow,
  spErrBox,
  spCaret,
  spResults,
  spOne,
  sqlBarChart,
  spHistView,
  spReset,
  spGenOpen,
  spGenSql,
  SQL_NODE_SAY,
  sqlPlanView,
  sqlPlanText,
  sqlErDiagram,
  SQL_VENDOR,
  sqlEng,
  sqlRelease,
  sqlLabSnapshot,
  sqlVendorUrl,
  sqlLib,
  sqlCreate,
  sqlErr,
  sqlSplit,
  sqlRunScript,
  sqlCommand,
  sqlPlayDb,
  sqlEnsureDataset,
  sqlLabDb,
  sqlLab,
  sqlSetupOf,
  sqlExplain,
  sqlPlanTotals,
  sqlFmt
};
