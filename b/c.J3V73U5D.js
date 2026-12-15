import {
  dbHero,
  dbMachine,
  dbMorph
} from "./c.QAXUBL3Y.js";
import {
  SQL_INTERVIEW
} from "./c.MYMF6FYF.js";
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

// src/js/gen/sql.js
var SQL_DATASETS = [{ "id": "shop", "title": "Online shop", "name": "Lumen Goods", "blurb": "Customers, products in nested categories, orders, order lines and reviews.", "tables": ["customers", "categories", "products", "orders", "order_items", "reviews"], "tweak": "UPDATE products SET price = price + 2.25, stock = stock + 3 WHERE product_id % 3 = 0;\nUPDATE orders SET status = 'cancelled' WHERE order_id IN (5, 23);\nINSERT INTO customers VALUES (21, 'Una Petrova', 'una.petrova@example.com', 'Bergen', '2025-03-01', 7),\n  (22, 'Varun Shetty', 'varun.shetty@example.com', 'Pune', '2024-12-20', NULL), (23, 'Wren Ashdown', 'wren.ashdown@example.com', NULL, '2025-04-04', NULL);\nINSERT INTO products VALUES (19, 'Clay planter', 6, 14.00, 12, false);\nINSERT INTO orders VALUES (61, 21, '2025-08-15 11:20', 'delivered', 'SPRING5'), (62, 9, '2025-12-30 10:00', 'placed', NULL);\nINSERT INTO order_items VALUES (61, 2, 1, 42.00), (61, 13, 3, 11.00);\nINSERT INTO reviews SELECT max(review_id) + 1, 2, 21, 2, '2025-08-24' FROM reviews;\nDELETE FROM reviews WHERE review_id = 3;\n", "sql": "-- Lumen Goods: a fictional online shop. Every name and number here is invented for teaching.\nCREATE TABLE categories (\n  category_id   integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  parent_id     integer REFERENCES categories(category_id)\n);\nCREATE TABLE customers (\n  customer_id   integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  email         text NOT NULL UNIQUE,\n  city          text,\n  joined_on     date NOT NULL,\n  referred_by   integer REFERENCES customers(customer_id)\n);\nCREATE TABLE products (\n  product_id    integer PRIMARY KEY,\n  name          text NOT NULL,\n  category_id   integer NOT NULL REFERENCES categories(category_id),\n  price         numeric(8,2) NOT NULL CHECK (price > 0),\n  stock         integer NOT NULL DEFAULT 0 CHECK (stock >= 0),\n  discontinued  boolean NOT NULL DEFAULT false\n);\nCREATE TABLE orders (\n  order_id      integer PRIMARY KEY,\n  customer_id   integer NOT NULL REFERENCES customers(customer_id),\n  ordered_at    timestamp NOT NULL,\n  status        text NOT NULL CHECK (status IN ('placed','shipped','delivered','cancelled','returned')),\n  coupon        text\n);\nCREATE TABLE order_items (\n  order_id      integer NOT NULL REFERENCES orders(order_id),\n  product_id    integer NOT NULL REFERENCES products(product_id),\n  quantity      integer NOT NULL CHECK (quantity > 0),\n  unit_price    numeric(8,2) NOT NULL,\n  PRIMARY KEY (order_id, product_id)\n);\nCREATE TABLE reviews (\n  review_id     integer PRIMARY KEY,\n  product_id    integer NOT NULL REFERENCES products(product_id),\n  customer_id   integer NOT NULL REFERENCES customers(customer_id),\n  stars         smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),\n  written_on    date NOT NULL,\n  UNIQUE (product_id, customer_id)\n);\n\nINSERT INTO categories VALUES\n  (1,'Home',NULL),(2,'Kitchen',1),(3,'Lighting',1),(4,'Outdoors',NULL),(5,'Camping',4),\n  (6,'Garden',4),(7,'Stationery',NULL),(8,'Notebooks',7),(9,'Pens',7),(10,'Gifts',NULL);\n\nINSERT INTO customers VALUES\n  (1,'Amara Okafor','amara.okafor@example.com','Lagos','2024-01-14',NULL),\n  (2,'Bastian Holm','bastian.holm@example.com','Oslo','2024-02-03',NULL),\n  (3,'Chiara Benedetti','chiara.b@example.com','Turin','2024-02-21',1),\n  (4,'Dev Raman','dev.raman@example.com','Pune','2024-03-09',NULL),\n  (5,'Elif Yildiz','elif.yildiz@example.com','Izmir','2024-03-30',2),\n  (6,'Farid Haddad','farid.h@example.com',NULL,'2024-04-12',NULL),\n  (7,'Greta Lind','greta.lind@example.com','Oslo','2024-05-02',2),\n  (8,'Hiro Tanabe','hiro.tanabe@example.com','Osaka','2024-05-19',NULL),\n  (9,'Ines Carvalho','ines.c@example.com','Porto','2024-06-07',3),\n  (10,'Jonah Mbeki','jonah.mbeki@example.com','Durban','2024-06-28',NULL),\n  (11,'Kavya Iyer','kavya.iyer@example.com','Pune','2024-07-15',4),\n  (12,'Luca Moretti','luca.moretti@example.com','Turin','2024-08-01',3),\n  (13,'Mei Lin Zhou','meilin.zhou@example.com','Chengdu','2024-08-22',NULL),\n  (14,'Noor Rahman','noor.rahman@example.com',NULL,'2024-09-10',6),\n  (15,'Oskar Wren','oskar.wren@example.com','Leeds','2024-10-04',NULL),\n  (16,'Priya Desai','priya.desai@example.com','Pune','2024-10-27',11),\n  (17,'Quinn Avery','quinn.avery@example.com','Leeds','2024-11-18',15),\n  (18,'Rosa Delgado','rosa.delgado@example.com','Lima','2024-12-05',NULL),\n  (19,'Sefa Mensah','sefa.mensah@example.com','Accra','2025-01-09',1),\n  (20,'Tomas Novak','tomas.novak@example.com','Brno','2025-02-14',NULL);\n\nINSERT INTO products VALUES\n  (1,'Linen tea towel',2,9.50,120,false),(2,'Cast-iron pan',2,42.00,18,false),(3,'Bamboo spoon set',2,12.75,64,false),\n  (4,'Ceramic pour-over',2,24.00,0,false),(5,'Paper lantern',3,15.00,40,false),(6,'Brass desk lamp',3,68.00,7,false),\n  (7,'Warm LED string',3,19.99,85,false),(8,'Two-person tent',5,129.00,9,false),(9,'Trail stove',5,54.50,22,false),\n  (10,'Insulated flask',5,27.00,51,false),(11,'Seed starter kit',6,18.25,33,false),(12,'Pruning shears',6,23.40,0,true),\n  (13,'Dot-grid notebook',8,11.00,200,false),(14,'Pocket journal',8,7.50,150,false),(15,'Fineliner pack',9,8.90,300,false),\n  (16,'Fountain pen',9,36.00,25,false),(17,'Gift card 25',10,25.00,999,false),(18,'Wrapping kit',10,6.40,0,true);\n\n-- 60 orders spread over 2025, placed by customers in a fixed pattern\nINSERT INTO orders\nSELECT g,\n       1 + (g * 7) % 20,\n       timestamp '2025-01-03 09:00' + (g * 5) * interval '1 day' + ((g * 37) % 600) * interval '1 minute',\n       CASE WHEN g % 11 = 0 THEN 'cancelled' WHEN g % 13 = 0 THEN 'returned'\n            WHEN g > 54 THEN 'placed' WHEN g > 50 THEN 'shipped' ELSE 'delivered' END,\n       CASE WHEN g % 6 = 0 THEN 'WELCOME10' WHEN g % 15 = 0 THEN 'SPRING5' END\nFROM generate_series(1, 60) AS g;\n\n-- 1 to 3 lines per order\nINSERT INTO order_items\nSELECT o.order_id, p.product_id, 1 + (o.order_id + p.product_id) % 3, p.price\nFROM orders o\nJOIN products p ON p.product_id IN (1 + (o.order_id * 5) % 18, 1 + (o.order_id * 11 + 3) % 18, 1 + (o.order_id * 13 + 7) % 18)\nWHERE p.product_id <> 1 + (o.order_id * 13 + 7) % 18 OR o.order_id % 2 = 0\nON CONFLICT DO NOTHING;\n\nINSERT INTO reviews\nSELECT row_number() OVER (ORDER BY o.order_id, oi.product_id), oi.product_id, o.customer_id,\n       1 + (o.order_id * 3 + oi.product_id) % 5, (o.ordered_at + interval '9 days')::date\nFROM orders o JOIN order_items oi USING (order_id)\nWHERE o.status = 'delivered' AND (o.order_id + oi.product_id) % 2 = 0\nON CONFLICT DO NOTHING;\n" }, { "id": "bank", "title": "Bank", "name": "Harbour Mutual", "blurb": "Branches, clients, current, savings and loan accounts, and the transfers between them.", "tables": ["branches", "clients", "accounts", "transfers"], "tweak": "UPDATE accounts SET balance = round(balance * 1.1, 2) WHERE account_id % 2 = 0;\nINSERT INTO clients VALUES (13, 'Mira Solberg', '1993-03-03', 2);\nINSERT INTO accounts VALUES (117, 13, 'current', '2025-04-01', 730.00, 200, NULL, 1);\nINSERT INTO transfers SELECT max(transfer_id) + 1, 117, 101, 950.00, '2025-07-01 09:00', 'rent' FROM transfers;\nINSERT INTO transfers SELECT max(transfer_id) + 1, NULL, 117, 300.00, '2025-07-02 12:00', NULL FROM transfers;\nINSERT INTO transfers SELECT max(transfer_id) + 1, 103, 105, 42.00, '2025-07-10 14:00', 'gift' FROM transfers;\nDELETE FROM transfers WHERE transfer_id = 7;\n", "sql": "-- Harbour Mutual: a fictional bank. Every name and number here is invented for teaching.\nCREATE TABLE branches (\n  branch_id     integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  city          text NOT NULL\n);\nCREATE TABLE clients (\n  client_id     integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  born_on       date NOT NULL,\n  home_branch   integer NOT NULL REFERENCES branches(branch_id)\n);\nCREATE TABLE accounts (\n  account_id    integer PRIMARY KEY,\n  client_id     integer NOT NULL REFERENCES clients(client_id),\n  kind          text NOT NULL CHECK (kind IN ('current','savings','loan')),\n  opened_on     date NOT NULL,\n  balance       numeric(12,2) NOT NULL,\n  overdraft     numeric(10,2) NOT NULL DEFAULT 0,\n  closed_on     date,\n  version       integer NOT NULL DEFAULT 1\n);\nCREATE TABLE transfers (\n  transfer_id   integer PRIMARY KEY,\n  from_account  integer REFERENCES accounts(account_id),\n  to_account    integer REFERENCES accounts(account_id),\n  amount        numeric(12,2) NOT NULL CHECK (amount > 0),\n  made_at       timestamp NOT NULL,\n  memo          text,\n  CHECK (from_account IS NOT NULL OR to_account IS NOT NULL),\n  CHECK (from_account IS DISTINCT FROM to_account)\n);\n\nINSERT INTO branches VALUES (1,'Quayside','Harbourton'),(2,'Old Mill','Harbourton'),(3,'Northgate','Fellbridge'),(4,'Lakeview','Wynmere');\n\nINSERT INTO clients VALUES\n  (1,'Ada Kowalczyk','1988-04-02',1),(2,'Bruno Salgado','1975-11-19',1),(3,'Cleo Fontaine','1999-07-30',2),\n  (4,'Dmitri Volkov','1964-01-08',3),(5,'Esi Owusu','1991-09-12',2),(6,'Finn Gallagher','2002-03-25',4),\n  (7,'Gaia Romano','1983-06-17',3),(8,'Hamza Qureshi','1970-12-01',1),(9,'Isla Brodie','1995-02-14',4),\n  (10,'Jae-won Park','1986-08-08',2),(11,'Kalani Kahale','1979-05-21',3),(12,'Lior Ben-David','2000-10-10',4);\n\nINSERT INTO accounts VALUES\n  (101,1,'current','2019-03-01',2450.00,500,NULL,1),(102,1,'savings','2020-06-15',18200.00,0,NULL,1),\n  (103,2,'current','2015-09-20',310.40,1000,NULL,1),(104,2,'loan','2022-01-10',-12000.00,0,NULL,1),\n  (105,3,'current','2021-11-05',95.10,250,NULL,1),(106,4,'current','2010-04-30',7800.00,2000,NULL,1),\n  (107,4,'savings','2010-04-30',64000.00,0,NULL,1),(108,5,'current','2018-02-14',1200.00,500,NULL,1),\n  (109,6,'current','2023-08-01',40.00,0,NULL,1),(110,7,'current','2016-12-12',5300.75,1500,NULL,1),\n  (111,7,'savings','2017-01-01',9100.00,0,'2025-06-30',1),(112,8,'current','2012-07-07',880.00,500,NULL,1),\n  (113,9,'savings','2024-02-29',3000.00,0,NULL,1),(114,10,'current','2019-10-10',15.00,300,NULL,1),\n  (115,11,'current','2014-05-05',22100.00,3000,NULL,1),(116,12,'current','2025-01-20',600.00,0,NULL,1);\n\n-- 120 transfers in a fixed pattern; a NULL side is a cash deposit (from) or a withdrawal (to)\nINSERT INTO transfers\nSELECT g,\n       CASE WHEN g % 9 = 0 THEN NULL ELSE 101 + (g * 5) % 16 END,\n       CASE WHEN g % 10 = 0 THEN NULL ELSE 101 + (g * 5 + 3 + g % 4) % 16 END,\n       round((10 + (g * 47) % 900 + (g % 7) * 0.25)::numeric, 2),\n       timestamp '2025-01-02 08:30' + g * interval '2 days 3 hours',\n       CASE WHEN g % 4 = 0 THEN 'rent' WHEN g % 5 = 0 THEN 'groceries' WHEN g % 7 = 0 THEN 'gift' END\nFROM generate_series(1, 120) AS g\nWHERE NOT (g % 9 = 0 AND g % 10 = 0);\n" }, { "id": "staff", "title": "Employees", "name": "Fernway Labs", "blurb": "Departments, people and who they report to, projects, assignments and salary history.", "tables": ["departments", "employees", "projects", "assignments", "salary_history"], "tweak": "UPDATE employees SET salary = salary + 3500 WHERE emp_id % 4 = 1;\nINSERT INTO employees VALUES (31, 'Pia Lindqvist', 1, 5, 'Engineer', '2025-05-12', 98000, NULL);\nINSERT INTO assignments VALUES (31, 3, 'engineer', 30), (7, 3, 'engineer', 15);\nINSERT INTO salary_history VALUES (31, '2025-05-12', 98000), (5, '2025-07-01', 190000);\nDELETE FROM assignments WHERE emp_id = 22 AND project_id = 6;\nINSERT INTO projects VALUES (9, 'Data platform', 1, '2025-05-01', NULL);\n", "sql": "-- Fernway Labs: a fictional company of 30 people. Every name and number here is invented for teaching.\nCREATE TABLE departments (\n  dept_id       integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  budget        numeric(12,2) NOT NULL\n);\nCREATE TABLE employees (\n  emp_id        integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  dept_id       integer REFERENCES departments(dept_id),\n  manager_id    integer REFERENCES employees(emp_id),\n  title         text NOT NULL,\n  hired_on      date NOT NULL,\n  salary        numeric(10,2) NOT NULL,\n  bonus         numeric(10,2)\n);\nCREATE TABLE projects (\n  project_id    integer PRIMARY KEY,\n  name          text NOT NULL,\n  dept_id       integer NOT NULL REFERENCES departments(dept_id),\n  starts_on     date NOT NULL,\n  ends_on       date\n);\nCREATE TABLE assignments (\n  emp_id        integer NOT NULL REFERENCES employees(emp_id),\n  project_id    integer NOT NULL REFERENCES projects(project_id),\n  role          text NOT NULL,\n  hours_week    integer NOT NULL CHECK (hours_week BETWEEN 1 AND 40),\n  PRIMARY KEY (emp_id, project_id)\n);\nCREATE TABLE salary_history (\n  emp_id        integer NOT NULL REFERENCES employees(emp_id),\n  changed_on    date NOT NULL,\n  salary        numeric(10,2) NOT NULL,\n  PRIMARY KEY (emp_id, changed_on)\n);\n\nINSERT INTO departments VALUES (1,'Engineering',2400000),(2,'Design',600000),(3,'Sales',900000),(4,'Support',450000),(5,'Research',800000),(6,'Legal',300000);\n\nINSERT INTO employees VALUES\n  (1,'Marisol Vega',NULL,NULL,'Chief Executive','2016-02-01',250000,40000),\n  (2,'Theo Nakamura',1,1,'VP Engineering','2016-06-15',198000,25000),\n  (3,'Wanjiru Kamau',3,1,'VP Sales','2017-01-09',176000,30000),\n  (4,'Rafael Duarte',2,1,'Head of Design','2017-09-18',152000,NULL),\n  (5,'Signe Aalto',1,2,'Engineering Manager','2018-03-05',164000,12000),\n  (6,'Kwame Asante',1,2,'Engineering Manager','2018-11-12',161000,12000),\n  (7,'Lena Fischer',1,5,'Senior Engineer','2019-02-25',142000,8000),\n  (8,'Omar Farouk',1,5,'Engineer','2021-07-19',118000,NULL),\n  (9,'Ying Chen',1,5,'Engineer','2022-01-10',115000,NULL),\n  (10,'Pablo Ortega',1,6,'Senior Engineer','2019-08-05',144000,8000),\n  (11,'Hana Sato',1,6,'Engineer','2022-05-23',116000,NULL),\n  (12,'Ruth Adeyemi',1,6,'Engineer','2023-03-13',112000,NULL),\n  (13,'Gustav Berg',2,4,'Senior Designer','2019-04-01',128000,5000),\n  (14,'Ananya Rao',2,4,'Designer','2021-10-04',104000,NULL),\n  (15,'Mateo Silva',2,4,'Designer','2023-06-26',98000,NULL),\n  (16,'Chloe Martin',3,3,'Account Lead','2018-05-14',121000,15000),\n  (17,'Idris Bello',3,16,'Account Executive','2020-09-08',89000,11000),\n  (18,'Freya Olsen',3,16,'Account Executive','2021-02-15',87000,9000),\n  (19,'Sanjay Pillai',3,16,'Account Executive','2024-01-22',82000,NULL),\n  (20,'Zara Haddad',4,1,'Head of Support','2018-07-30',109000,4000),\n  (21,'Niko Laine',4,20,'Support Specialist','2020-03-02',68000,NULL),\n  (22,'Amaka Eze',4,20,'Support Specialist','2022-08-29',66000,NULL),\n  (23,'Bea Lindqvist',4,20,'Support Specialist','2024-04-08',64000,NULL),\n  (24,'Yusuf Demir',5,1,'Research Lead','2017-11-27',171000,10000),\n  (25,'Clara Weiss',5,24,'Research Scientist','2020-01-13',139000,6000),\n  (26,'Arjun Mehta',5,24,'Research Scientist','2021-09-20',134000,6000),\n  (27,'Tamar Cohen',6,1,'General Counsel','2019-06-03',182000,NULL),\n  (28,'Elio Conti',6,27,'Paralegal','2023-01-16',72000,NULL),\n  (29,'Mira Petrova',1,5,'Engineer','2025-02-03',114000,NULL),\n  (30,'Jonas Weber',NULL,1,'Chief of Staff','2024-09-09',150000,NULL);\n\nINSERT INTO projects VALUES\n  (1,'Atlas search',1,'2024-01-08',NULL),(2,'Billing rewrite',1,'2024-04-01','2025-03-28'),(3,'Mobile app 2',1,'2025-01-06',NULL),\n  (4,'Brand refresh',2,'2024-09-02','2025-02-14'),(5,'Enterprise push',3,'2025-01-13',NULL),(6,'Help centre',4,'2024-06-03',NULL),\n  (7,'Ranking study',5,'2024-03-04',NULL),(8,'Contract templates',6,'2025-04-07',NULL);\n\nINSERT INTO assignments VALUES\n  (5,1,'lead',10),(7,1,'engineer',30),(8,1,'engineer',40),(9,2,'engineer',40),(10,2,'lead',20),(11,3,'engineer',40),\n  (12,3,'engineer',40),(6,3,'lead',10),(13,4,'lead',30),(14,4,'designer',40),(15,3,'designer',20),(14,3,'designer',10),\n  (16,5,'lead',20),(17,5,'seller',40),(18,5,'seller',40),(20,6,'lead',15),(21,6,'writer',20),(22,6,'writer',20),\n  (24,7,'lead',10),(25,7,'scientist',40),(26,7,'scientist',30),(26,1,'advisor',10),(27,8,'lead',10),(28,8,'paralegal',30),(29,1,'engineer',40);\n\n-- each person's salary on the day they joined and at every yearly review since, ending at today's salary\nINSERT INTO salary_history\nSELECT e.emp_id, (e.hired_on + (y * interval '1 year'))::date,\n       round(e.salary / power(1.04, n.years - y), -2)\nFROM employees e\nCROSS JOIN LATERAL (SELECT LEAST(9, extract(year FROM age(date '2025-06-01', e.hired_on))::int) AS years) n\nCROSS JOIN LATERAL generate_series(0, n.years) AS y;\n" }, { "id": "clinic", "title": "Healthcare", "name": "Brightwater Clinic", "blurb": "Doctors, patients, appointments and the medicines prescribed at them.", "tables": ["doctors", "patients", "appointments", "medicines", "prescriptions"], "tweak": "INSERT INTO doctors VALUES (7, 'Dr. Ana Sousa', 'Neurology', 'B1');\nINSERT INTO patients VALUES (16, 'Pavel Novak', '1969-02-02', 'B+', '{penicillin}'), (17, 'Quill Baker', '2015-06-06', 'A+', '{}');\nINSERT INTO appointments VALUES (81, 16, 3, '2025-04-01 09:00', 60, 'attended'), (82, 2, 1, '2025-04-01 10:30', 15, 'no_show'), (83, 17, 5, '2025-04-02 09:00', 30, 'attended');\nINSERT INTO prescriptions VALUES (81, 3, 2, 30);\nUPDATE appointments SET status = 'cancelled' WHERE appt_id = 10;\n", "sql": "-- Brightwater Clinic: a fictional outpatient clinic. Every patient, doctor and visit here is invented for teaching;\n-- no real person's health information is used.\nCREATE TABLE doctors (\n  doctor_id     integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  specialty     text NOT NULL,\n  room          text\n);\nCREATE TABLE patients (\n  patient_id    integer PRIMARY KEY,\n  full_name     text NOT NULL,\n  born_on       date NOT NULL,\n  blood_type    text CHECK (blood_type IN ('O+','O-','A+','A-','B+','B-','AB+','AB-')),\n  allergies     text[] NOT NULL DEFAULT '{}'\n);\nCREATE TABLE appointments (\n  appt_id       integer PRIMARY KEY,\n  patient_id    integer NOT NULL REFERENCES patients(patient_id),\n  doctor_id     integer NOT NULL REFERENCES doctors(doctor_id),\n  starts_at     timestamp NOT NULL,\n  minutes       integer NOT NULL CHECK (minutes IN (15, 30, 45, 60)),\n  status        text NOT NULL CHECK (status IN ('booked','attended','no_show','cancelled')),\n  UNIQUE (doctor_id, starts_at)\n);\nCREATE TABLE medicines (\n  medicine_id   integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  form          text NOT NULL\n);\nCREATE TABLE prescriptions (\n  appt_id       integer NOT NULL REFERENCES appointments(appt_id),\n  medicine_id   integer NOT NULL REFERENCES medicines(medicine_id),\n  daily_doses   integer NOT NULL CHECK (daily_doses BETWEEN 1 AND 4),\n  days          integer NOT NULL CHECK (days > 0),\n  PRIMARY KEY (appt_id, medicine_id)\n);\n\nINSERT INTO doctors VALUES\n  (1,'Dr. Imani Rhodes','General practice','A1'),(2,'Dr. Felix Brandt','General practice','A2'),\n  (3,'Dr. Noa Peretz','Cardiology','B4'),(4,'Dr. Samir Khoury','Dermatology','C2'),\n  (5,'Dr. Lucia Ferraro','Paediatrics','A5'),(6,'Dr. Owen Price','Physiotherapy',NULL);\n\nINSERT INTO patients VALUES\n  (1,'Adele Morrow','1958-03-11','A+','{penicillin}'),(2,'Bilal Shah','1990-07-04','O+','{}'),\n  (3,'Corin Hale','2016-12-20','B-','{peanuts}'),(4,'Dana Whitfield','1972-09-28',NULL,'{}'),\n  (5,'Emeka Obi','1985-01-15','O-','{latex,penicillin}'),(6,'Fern Ashby','2019-05-09','A-','{}'),\n  (7,'Gideon Price','1949-11-30','AB+','{}'),(8,'Hollis Grant','2001-02-17','O+','{ibuprofen}'),\n  (9,'Iris Valente','1966-06-06','B+','{}'),(10,'Jory Fenwick','2012-08-23',NULL,'{}'),\n  (11,'Keziah Moss','1994-04-01','A+','{}'),(12,'Leif Sandberg','1981-10-14','O+','{shellfish}'),\n  (13,'Maren Holt','1977-12-03','A-','{}'),(14,'Nadia Rahimi','2008-03-19','B+','{}'),\n  (15,'Otto Kranz','1953-07-27','O-','{aspirin}');\n\nINSERT INTO medicines VALUES (1,'Amoxeline','capsule'),(2,'Dermacalm','cream'),(3,'Cardiolex','tablet'),\n  (4,'Painaway','tablet'),(5,'Breathe-Easy','inhaler'),(6,'Kidsfever','syrup'),(7,'Restorin','tablet');\n\n-- 80 appointments over the first 20 weekdays of March 2025, 4 a day\nINSERT INTO appointments\nSELECT g,\n       1 + (g * 7) % 15,\n       1 + (g * 5) % 6,\n       timestamp '2025-03-03 08:00' + ((g - 1) / 4) * interval '1 day' + ((g - 1) % 4) * interval '90 minutes'\n         + (((g - 1) / 20) * 2) * interval '1 day',\n       (ARRAY[15, 30, 30, 45, 60])[1 + g % 5],\n       CASE WHEN g > 72 THEN 'booked' WHEN g % 9 = 0 THEN 'no_show' WHEN g % 14 = 0 THEN 'cancelled' ELSE 'attended' END\nFROM generate_series(1, 80) AS g;\n\nINSERT INTO prescriptions\nSELECT a.appt_id, 1 + (a.appt_id * 3 + d.k) % 7, 1 + (a.appt_id + d.k) % 3, 5 + (a.appt_id * 2 + d.k) % 26\nFROM appointments a CROSS JOIN (VALUES (0), (1)) AS d(k)\nWHERE a.status = 'attended' AND (d.k = 0 OR a.appt_id % 4 = 0) AND a.appt_id % 3 <> 1\nON CONFLICT DO NOTHING;\n" }, { "id": "warehouse", "title": "Inventory", "name": "Copperline Supply", "blurb": "Suppliers, items, stock in three warehouses and every movement in and out.", "tables": ["suppliers", "warehouses", "items", "stock", "movements"], "tweak": "UPDATE stock SET on_hand = on_hand + 12 WHERE (warehouse_id + length(sku)) % 2 = 0;\nUPDATE items SET unit_cost = unit_cost + 1.10 WHERE supplier_id = 2;\nINSERT INTO suppliers VALUES (6, 'Tidewater Glass', 'Portugal', 7);\nINSERT INTO items VALUES ('KT-404', 'Spirit level', 1, 16.50, 0.80, 30);\nINSERT INTO stock VALUES (1, 'KT-404', 25, 5), (3, 'KT-404', 4, 0);\nINSERT INTO movements SELECT max(movement_id) + 1, 1, 'KT-404', 25, 'received', '2025-06-10 08:00' FROM movements;\nINSERT INTO movements SELECT max(movement_id) + 1, 2, 'MF-022', -9, 'damaged', '2025-06-11 15:00' FROM movements;\nINSERT INTO movements SELECT (SELECT max(movement_id) FROM movements) + g, 1, 'ST-530', -1, 'picked', timestamp '2025-06-12 23:05' + g * interval '1 day' FROM generate_series(1, 6) g;\nUPDATE stock SET on_hand = on_hand + 5 WHERE sku = 'BP-701';\n", "sql": "-- Copperline Supply: a fictional distributor with three warehouses. Every name and number here is invented for teaching.\nCREATE TABLE suppliers (\n  supplier_id   integer PRIMARY KEY,\n  name          text NOT NULL UNIQUE,\n  country       text NOT NULL,\n  lead_days     integer NOT NULL\n);\nCREATE TABLE warehouses (\n  warehouse_id  integer PRIMARY KEY,\n  code          char(3) NOT NULL UNIQUE,\n  city          text NOT NULL,\n  capacity      integer NOT NULL\n);\nCREATE TABLE items (\n  sku           text PRIMARY KEY,\n  name          text NOT NULL,\n  supplier_id   integer NOT NULL REFERENCES suppliers(supplier_id),\n  unit_cost     numeric(8,2) NOT NULL,\n  weight_kg     numeric(6,2) NOT NULL,\n  reorder_at    integer NOT NULL\n);\nCREATE TABLE stock (\n  warehouse_id  integer NOT NULL REFERENCES warehouses(warehouse_id),\n  sku           text NOT NULL REFERENCES items(sku),\n  on_hand       integer NOT NULL CHECK (on_hand >= 0),\n  reserved      integer NOT NULL DEFAULT 0 CHECK (reserved >= 0),\n  PRIMARY KEY (warehouse_id, sku),\n  CHECK (reserved <= on_hand)\n);\nCREATE TABLE movements (\n  movement_id   integer PRIMARY KEY,\n  warehouse_id  integer NOT NULL REFERENCES warehouses(warehouse_id),\n  sku           text NOT NULL REFERENCES items(sku),\n  change        integer NOT NULL CHECK (change <> 0),\n  reason        text NOT NULL CHECK (reason IN ('received','picked','damaged','counted','moved')),\n  moved_at      timestamp NOT NULL\n);\n\nINSERT INTO suppliers VALUES (1,'Kestrel Tools','Germany',12),(2,'Mapleforge','Canada',9),(3,'Saffron Textiles','India',21),\n  (4,'Bluefin Plastics','Vietnam',28),(5,'Granite & Co','Italy',15);\nINSERT INTO warehouses VALUES (1,'HRB','Harbourton',12000),(2,'FLB','Fellbridge',8000),(3,'WYN','Wynmere',5000);\n\nINSERT INTO items VALUES\n  ('KT-100','Socket set',1,31.20,2.40,40),('KT-205','Torque wrench',1,58.00,1.90,15),('KT-310','Drill bits (20)',1,12.40,0.60,60),\n  ('MF-010','Maple cutting board',2,14.10,1.20,50),('MF-022','Oak shelf',2,27.75,4.80,20),('MF-031','Birch crate',2,9.30,2.10,80),\n  ('ST-501','Cotton apron',3,6.20,0.30,100),('ST-517','Wool throw',3,22.60,1.10,30),('ST-530','Canvas tote',3,3.90,0.20,150),\n  ('BP-701','Storage bin 30L',4,4.75,0.90,120),('BP-715','Watering can',4,5.10,0.70,90),('BP-722','Crate lid',4,1.20,0.20,200),\n  ('GC-901','Marble coaster (4)',5,11.80,1.40,40),('GC-918','Stone mortar',5,19.90,3.30,25);\n\nINSERT INTO stock\nSELECT w.warehouse_id, i.sku,\n       (length(i.sku) * 37 + w.warehouse_id * 53 + ascii(substr(i.sku, 4, 1)) * 7) % 260,\n       0\nFROM warehouses w CROSS JOIN items i\nWHERE (w.warehouse_id + ascii(substr(i.sku, 6, 1))) % 4 <> 0;\nUPDATE stock SET reserved = on_hand / 5 WHERE on_hand > 0 AND (warehouse_id + on_hand) % 3 = 0;\n\nINSERT INTO movements\nSELECT g, s.warehouse_id, s.sku,\n       CASE WHEN g % 5 = 0 THEN 40 + g % 30 WHEN g % 17 = 0 THEN -(1 + g % 3) ELSE -(1 + (g * 7) % 12) END,\n       CASE WHEN g % 5 = 0 THEN 'received' WHEN g % 17 = 0 THEN 'damaged' WHEN g % 23 = 0 THEN 'counted' ELSE 'picked' END,\n       timestamp '2025-04-01 07:00' + g * interval '3 hours 20 minutes'\nFROM generate_series(1, 150) AS g\nJOIN LATERAL (SELECT warehouse_id, sku FROM stock ORDER BY warehouse_id, sku OFFSET (g * 7) % (SELECT count(*) FROM stock) LIMIT 1) s ON true;\n" }, { "id": "social", "title": "Social media", "name": "Murmur", "blurb": "Users, who follows whom, posts and replies, likes and tags.", "tables": ["users", "follows", "posts", "likes", "tags"], "tweak": "INSERT INTO users VALUES (13, '@tallship', 'Mateo Silva', '2025-01-15 09:00', true);\nINSERT INTO follows VALUES (13, 1, '2025-01-16 10:00'), (2, 13, '2025-01-20 12:00'), (1, 13, '2025-01-21 08:00'), (13, 6, '2025-01-22 09:00'), (13, 7, '2025-01-22 09:05');\nINSERT INTO posts VALUES (65, 13, 'Lighthouse walk at dawn.', '2025-02-21 06:30', NULL), (66, 4, 'Second loaf, better crumb.', '2025-02-22 09:15', 2);\nINSERT INTO likes VALUES (1, 65, '2025-02-21 07:00'), (5, 65, '2025-02-21 08:00'), (13, 2, '2025-02-22 10:00');\nINSERT INTO likes SELECT u, 65, '2025-02-21 09:00' FROM generate_series(2, 12) u WHERE u <> 5 ON CONFLICT DO NOTHING;\nINSERT INTO tags VALUES (65, 'outdoors'), (65, 'weekend');\nDELETE FROM likes WHERE post_id = 9;\n", "sql": "-- Murmur: a fictional small social network. Every user and post here is invented for teaching.\nCREATE TABLE users (\n  user_id       integer PRIMARY KEY,\n  handle        text NOT NULL UNIQUE,\n  display_name  text NOT NULL,\n  joined_at     timestamp NOT NULL,\n  verified      boolean NOT NULL DEFAULT false\n);\nCREATE TABLE follows (\n  follower_id   integer NOT NULL REFERENCES users(user_id),\n  followee_id   integer NOT NULL REFERENCES users(user_id),\n  since         timestamp NOT NULL,\n  PRIMARY KEY (follower_id, followee_id),\n  CHECK (follower_id <> followee_id)\n);\nCREATE TABLE posts (\n  post_id       integer PRIMARY KEY,\n  author_id     integer NOT NULL REFERENCES users(user_id),\n  body          text NOT NULL,\n  posted_at     timestamp NOT NULL,\n  reply_to      integer REFERENCES posts(post_id)\n);\nCREATE TABLE likes (\n  user_id       integer NOT NULL REFERENCES users(user_id),\n  post_id       integer NOT NULL REFERENCES posts(post_id),\n  liked_at      timestamp NOT NULL,\n  PRIMARY KEY (user_id, post_id)\n);\nCREATE TABLE tags (\n  post_id       integer NOT NULL REFERENCES posts(post_id),\n  tag           text NOT NULL,\n  PRIMARY KEY (post_id, tag)\n);\n\nINSERT INTO users VALUES\n  (1,'@kiteflyer','Ama Boateng','2024-01-02 10:00',true),(2,'@quietfox','Ben Kühn','2024-01-05 18:20',false),\n  (3,'@tidepool','Carmen Ruiz','2024-01-19 07:45',true),(4,'@rootcellar','Dag Eriksen','2024-02-11 21:10',false),\n  (5,'@lanternfish','Eun-ji Song','2024-03-03 12:00',false),(6,'@papercrane','Fatima Zahra','2024-03-22 09:30',true),\n  (7,'@slowbrew','Gus Hartley','2024-04-14 16:05',false),(8,'@northstar','Hedda Lund','2024-05-01 08:15',false),\n  (9,'@mossgarden','Ivo Petrov','2024-06-09 19:40',false),(10,'@saltmarsh','Jia Hui Tan','2024-07-27 11:25',true),\n  (11,'@inkwell','Kofi Mensah','2024-09-13 14:50',false),(12,'@glasshouse','Lucie Moreau','2024-11-30 20:00',false);\n\nINSERT INTO follows\nSELECT a.user_id, b.user_id, greatest(a.joined_at, b.joined_at) + ((a.user_id * b.user_id) % 40) * interval '1 day'\nFROM users a JOIN users b ON a.user_id <> b.user_id\nWHERE (a.user_id * 3 + b.user_id * 5) % 7 < 3 OR b.user_id IN (1, 3);\n\nINSERT INTO posts\nSELECT g,\n       1 + (g * 5) % 12,\n       (ARRAY['First frost on the allotment this morning.','Tried a new bread recipe; the crust cracked beautifully.',\n              'Anyone else counting birds this weekend?','Finished the long trail, legs are jelly.',\n              'Small win: fixed the squeaky gate.','Reading by lantern light tonight.',\n              'The tide came in faster than the chart said.','New sketchbook, first page is always the hardest.'])[1 + g % 8],\n       timestamp '2025-02-01 08:00' + g * interval '7 hours 13 minutes',\n       CASE WHEN g > 10 AND g % 4 = 0 THEN g - 1 - (g % 7) END\nFROM generate_series(1, 64) AS g;\n\nINSERT INTO likes\nSELECT u.user_id, p.post_id, p.posted_at + ((u.user_id * 13 + p.post_id) % 50) * interval '10 minutes'\nFROM users u JOIN posts p ON u.user_id <> p.author_id\nWHERE (u.user_id * 7 + p.post_id * 3) % 5 = 0 OR (p.post_id % 9 = 0 AND u.user_id % 2 = 0);\n\nINSERT INTO tags\nSELECT post_id, t FROM posts\nCROSS JOIN LATERAL (VALUES (CASE WHEN post_id % 8 IN (0, 6) THEN 'outdoors' WHEN post_id % 8 IN (1, 4) THEN 'home' ELSE 'life' END),\n                           (CASE WHEN post_id % 3 = 0 THEN 'weekend' END)) AS v(t)\nWHERE t IS NOT NULL;\n" }];
var SQL_LEVELS = [{ "n": 1, "title": "Foundations", "blurb": "What a database is and how tables hold data, then reading rows, keys and constraints, and changing rows.", "concepts": ["what-is-a-database", "tables-rows-columns", "select", "where", "order-by", "limit-offset", "distinct", "null-handling", "data-types", "primary-keys", "unique-constraints", "composite-keys", "foreign-keys", "relationships", "schemas", "insert", "update", "delete", "relational-architecture"] }, { "n": 2, "title": "Intermediate SQL", "blurb": "Summarise, combine and rank rows: grouping, every kind of join, subqueries, CTEs and window functions.", "concepts": ["aggregates", "group-by", "having", "inner-join", "left-join", "right-join", "full-outer-join", "cross-join", "self-join", "subqueries", "correlated-subqueries", "union", "exists-in", "case", "cte", "recursive-cte", "window-functions", "row-number", "rank-dense-rank", "lead-lag", "running-totals"] }, { "n": 3, "title": "Database Engineering", "blurb": "Design tables that stay correct, then look underneath: pages on disk, indexes, plans and the optimizer.", "concepts": ["normalization", "denormalization", "functional-dependencies", "pages-and-storage", "btree-indexes", "hash-indexes", "composite-indexes", "covering-indexes", "index-selectivity", "full-table-scan", "index-scan", "execution-plans", "query-optimizer", "nested-loop-join", "hash-join", "merge-join", "explain-analyze", "query-performance"] }, { "n": 4, "title": "Advanced Database Architecture", "blurb": "Keep data safe when many people write at once, and keep it running across many machines.", "concepts": ["acid", "transactions", "commit-rollback", "isolation-levels", "dirty-reads", "non-repeatable-reads", "phantom-reads", "optimistic-locking", "pessimistic-locking", "deadlocks", "mvcc", "write-ahead-logging", "connection-pooling", "read-replicas", "replication", "partitioning", "sharding", "failover", "backup-recovery", "migrations"] }];
var SQL_CONCEPTS = { "where": { "id": "where", "title": "WHERE: keep only the rows you want", "sim": "pipeline", "keywords": ["filter", "condition", "predicate"], "setup": "CREATE TABLE plants (\n  plant_id   integer PRIMARY KEY,\n  name       text NOT NULL,\n  kind       text NOT NULL,\n  price      numeric(6,2) NOT NULL,\n  in_stock   integer NOT NULL\n);\nINSERT INTO plants VALUES\n  (1, 'Snake plant', 'indoor', 18.00, 12),\n  (2, 'Lavender', 'outdoor', 7.50, 40),\n  (3, 'Fiddle-leaf fig', 'indoor', 45.00, 3),\n  (4, 'Rosemary', 'outdoor', 6.00, 0),\n  (5, 'Pothos', 'indoor', 9.90, 25),\n  (6, 'Olive tree', 'outdoor', 89.00, 2),\n  (7, 'Peace lily', 'indoor', 22.50, 0),\n  (8, 'Thyme', 'outdoor', 5.50, 31);\n", "sql": "SELECT *\nFROM plants\nWHERE kind = 'indoor' AND in_stock > 0;\n", "what": "`WHERE` is a test that every row of the table must pass. Rows where the test is true go on to the result; every other row is left out.", "need": "Tables hold far more rows than any one question needs. A shop with a million orders wants the five placed today, not all of them.", "analogy": "A bouncer at a door with a list of rules. Every person is checked against the rules, one at a time; only the people who pass get in.", "how": ["PostgreSQL reads the rows of the table in `FROM`.", "For each row it works out the `WHERE` test using that row's values.", "If the answer is TRUE, the row is kept. FALSE, or UNKNOWN when a NULL is involved, means the row is dropped.", "Only after filtering does `SELECT` pick the columns to show."], "takeaways": ["`WHERE` runs once per row and keeps a row only when its test is TRUE.", "Combine tests with `AND` (both must be true) and `OR` (either may be).", "Text is compared exactly: `'Indoor'` and `'indoor'` are different values.", "`WHERE` runs before `SELECT`, so it cannot use a column alias you define in `SELECT`."], "mistake": "Writing `WHERE kind = indoor` without quotes. PostgreSQL then looks for a column named indoor and fails. Text values always go in single quotes.", "play": "SELECT name, price\nFROM products\nWHERE price < 20 AND NOT discontinued;", "play_ds": "shop", "say": { "from": "**FROM plants**: PostgreSQL starts with every row of the table, in the order they happen to sit on disk." }, "quiz": [{ "q": "Which rows does `WHERE price > 10 OR in_stock = 0` keep from this table?", "opts": ["Only rows that are both over 10 and out of stock", "Rows that are over 10, plus rows that are out of stock", "Every row, because OR always passes"], "a": 1, "why": "`OR` is TRUE when either side is TRUE. Snake plant (18.00) passes on price; Rosemary (6.00, 0 in stock) passes on stock." }, { "q": "Why can't you write `SELECT price * 2 AS doubled FROM plants WHERE doubled > 20`?", "opts": ["Because `WHERE` runs before `SELECT` creates the alias", "Because aliases must be in capital letters", "Because you can't multiply in SELECT"], "a": 0, "why": "PostgreSQL filters rows first and computes the `SELECT` list afterwards, so `doubled` does not exist yet when `WHERE` runs. Repeat the expression: `WHERE price * 2 > 20`." }] }, "primary-keys": { "id": "primary-keys", "title": "Primary keys: one name for every row", "sim": "script", "keywords": ["pk", "identity", "duplicate key"], "setup": "", "sql": "CREATE TABLE members (\n  member_id  integer PRIMARY KEY,\n  name       text NOT NULL,\n  city       text\n);\nINSERT INTO members VALUES (1, 'Ines', 'Porto');\nINSERT INTO members VALUES (2, 'Ines', 'Lyon');\nINSERT INTO members VALUES (2, 'Tomas', 'Brno');\nINSERT INTO members (name, city) VALUES ('Kofi', 'Accra');\nUPDATE members SET city = 'Lisbon' WHERE member_id = 1;\n", "what": "A primary key is the column (or columns) whose value is different in every row and never missing. It is the row's name: the one thing you can always use to point at exactly that row.", "need": "Two members can share a name and a city. Without a value that is guaranteed to be unique, `UPDATE … WHERE name = 'Ines'` could change the wrong person, and other tables would have nothing reliable to point at.", "analogy": "A passport number. Many people are called Ines; only one passport has number 2. Border staff check the number, not the name.", "how": ["`PRIMARY KEY` on a column means two things at once: UNIQUE and NOT NULL.", "PostgreSQL builds an index on the key, so checking for a duplicate is a quick lookup, not a scan.", "An INSERT whose key already exists is rejected with error 23505; a row with no key is rejected with 23502.", "Other tables refer to a row by its primary key (that's a foreign key, the next lessons)."], "takeaways": ["A primary key is unique and never NULL, and a table has at most one.", "Pick a value that never changes. An id number is safer than an email address, which people do change.", "Duplicates are refused by the database itself, whatever app sends the row.", "Rows with the same name are fine: only the key must differ."], "mistake": "Using a real-world value that can change or repeat, like a phone number, as the primary key. When it changes, every table that points at it must change too.", "play": "INSERT INTO customers (customer_id, full_name, email, joined_on)\nVALUES (1, 'Someone New', 'new@example.com', current_date);", "play_ds": "shop", "steps": [{ "say": "`CREATE TABLE` makes an empty table. `member_id integer PRIMARY KEY` tells PostgreSQL: every row needs a member_id, and no two rows may share one.", "expect": "ok" }, { "say": "The first member arrives with key 1. The table was empty, so the key is free.", "expect": "ok" }, { "say": "Another Ines, also from somewhere else. The name repeats, and that is fine: only `member_id` must be unique, and 2 is free.", "expect": "ok" }, { "say": "A different person tries to take key 2. PostgreSQL checks the key's index, finds 2 already there, and refuses the whole row.", "why": "If two rows shared key 2, `WHERE member_id = 2` would no longer mean one person.", "expect": "error" }, { "say": "This row leaves out `member_id`. A primary key can never be NULL, so it is refused too.", "expect": "error" }, { "pre": "To change exactly one member, name them by their key. `WHERE member_id = 1` can only ever match one row.", "say": "Only the first Ines moves to Lisbon. The second Ines, with key 2, is untouched.", "expect": "ok" }], "quiz": [{ "q": "A table has `email text PRIMARY KEY`. A customer changes their email. What is the problem?", "opts": ["None: keys can change freely", "Every other table that refers to the old email must be updated too", "PostgreSQL forbids text primary keys"], "a": 1, "why": "A primary key is what other tables point at. A value that changes forces changes everywhere it is used, which is why stable ids are the usual choice." }, { "q": "Members 1 and 2 are both called Ines. What does `SELECT count(*) FROM members WHERE name = 'Ines'` return?", "opts": ["2", "1, because the second Ines is refused", "An error"], "a": 0, "why": "Only the primary key (member_id) must be unique. Two rows may share a name as long as their ids differ.", "run": "CREATE TABLE members (member_id integer PRIMARY KEY, name text NOT NULL, city text);\nINSERT INTO members VALUES (1, 'Ines', 'Porto'), (2, 'Ines', 'Lyon');\nSELECT count(*) FROM members WHERE name = 'Ines';\n", "rows": [["2"]] }] }, "relational-architecture": { "id": "relational-architecture", "title": "Inside a relational database", "mistake": "Thinking the database reads the whole table for every query. With a key or an index the planner can go straight to the rows it needs; EXPLAIN shows which way it chose.", "sim": "arch", "keywords": ["parser", "planner", "executor", "buffer", "pages", "wal", "architecture"], "setup": "CREATE TABLE books (\n  book_id   integer PRIMARY KEY,\n  title     text NOT NULL,\n  author    text NOT NULL,\n  year      integer\n);\nINSERT INTO books\nSELECT g, 'Book ' || g, (ARRAY['Achebe','Borges','Calvino','Duras','Ellison'])[1 + g % 5], 1950 + g % 70\nFROM generate_series(1, 2000) AS g;\nANALYZE books;\n", "sql": "SELECT title, year FROM books WHERE book_id = 1234;", "what": "A relational database server is a chain of parts. Your SQL is text; the server parses it, checks the names, plans how to run it, runs the plan, and reads or writes 8 KB pages of data, logging every change before it happens.", "need": "Knowing the parts tells you where time goes and where errors come from. A typo fails in the parser, a missing table in the analyzer, a slow query is usually the plan or the pages it reads.", "analogy": "A restaurant kitchen. The waiter takes your order (the client), the chef reads it (parser), checks the pantry has everything (analyzer), decides the order to cook in (planner), cooks (executor), fetching ingredients from the fridge (buffer cache) or the storeroom (disk), and writes every stock change in a ledger first (write-ahead log).", "how": ["The client sends the statement as plain text.", "The parser turns the text into a tree; the analyzer looks up every table and column.", "The planner estimates the cost of different ways to run it and picks the cheapest.", "The executor runs the plan and asks the buffer cache for the pages it needs.", "A change is written to the write-ahead log before the changed page is written, so a crash can be recovered."], "takeaways": ["SQL says what you want; the planner decides how to get it.", "All data lives in fixed-size pages, 8 KB in PostgreSQL. Reading fewer pages is what makes queries fast.", "The buffer cache keeps recently used pages in memory.", "The write-ahead log is why a committed change survives a crash."], "edit_say": "Try a statement with a typo, a missing table, a query without WHERE, or an UPDATE, and watch where it stops and what it touches.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM orders WHERE order_id = 42;", "play_ds": "shop", "say": { "client": "Your app sends `SELECT title, year FROM books WHERE book_id = 1234` to the server as plain text. Nothing has been read yet." }, "quiz": [{ "q": "You run `SELEC * FROM books`. Which part of the server reports the error?", "opts": ["The parser", "The planner", "The executor"], "a": 0, "why": "The grammar is checked first. `SELEC` is not a keyword, so the statement never reaches the planner. Try it with Your SQL." }, { "q": "What plan does `EXPLAIN (COSTS OFF) SELECT title FROM books WHERE book_id = 1234` show?", "opts": ["An index scan on the primary key, straight to one row", "A sequential scan of all 2,000 books", "No plan: EXPLAIN runs the query instead"], "a": 0, "why": "book_id is the primary key, so it has an index. The planner uses it to jump to the one row instead of reading every page.", "run": "EXPLAIN (COSTS OFF) SELECT title FROM books WHERE book_id = 1234;\n", "rows": [["Index Scan using books_pkey on books"], ["  Index Cond: (book_id = 1234)"]] }] }, "what-is-a-database": { "id": "what-is-a-database", "title": "What is a database?", "mistake": "Treating a database like a shared spreadsheet and checking the data only in the app. Rules such as CHECK, NOT NULL and keys belong in the table, where every program that writes must obey them.", "sim": "script", "keywords": ["dbms", "storage", "persist", "introduction"], "setup": "", "intro": "An empty PostgreSQL database. Watch it do the three jobs every database does: **store** data, **protect** it with rules, and **answer** questions about it.", "sql": "CREATE TABLE lamps (\n  lamp_id  integer PRIMARY KEY,\n  room     text NOT NULL,\n  watts    integer NOT NULL CHECK (watts > 0)\n);\nINSERT INTO lamps VALUES (1, 'kitchen', 9), (2, 'hall', 5), (3, 'kitchen', 12);\nINSERT INTO lamps VALUES (4, 'study', -40);\nSELECT room, sum(watts) AS total_watts FROM lamps GROUP BY room ORDER BY room;\n", "what": "A database is a program that keeps data safe on disk, enforces the rules you give it, and answers questions about the data in a language (SQL), however many people use it at once.", "need": "A spreadsheet or a file can hold data, but nothing stops a wrong value, two people overwriting each other, or a crash halfway through a save. A database guards against all three.", "analogy": "A library with a strict librarian. Books go on shelves in a known place (storage), damaged or mislabelled books are refused at the desk (rules), and you ask the librarian a question instead of searching every shelf yourself (queries).", "how": ["You describe the shape of your data once, as tables with columns and rules.", "Every change goes through the database, which checks it against the rules first.", "You ask questions in SQL; the database works out how to find the answer.", "Accepted changes are written so they survive a crash or a power cut."], "takeaways": ["A database stores data, enforces rules on it and answers questions about it.", "Rules such as `CHECK (watts > 0)` are checked by the database, so no app can sneak bad data in.", "A query describes the answer you want, not the steps to find it.", "PostgreSQL is a relational database: it keeps data in tables of rows and columns."], "play": "SELECT city, count(*) AS customers\nFROM customers\nGROUP BY city\nORDER BY customers DESC;", "play_ds": "shop", "steps": [{ "say": "**Store.** First the database is told the shape of the data: a table of lamps, each with an id, a room and its watts, and a rule that watts must be above zero.", "expect": "ok" }, { "say": "Three lamps arrive in one statement. The database checks each against the rules, then stores them.", "expect": "ok" }, { "say": "**Protect.** A lamp with minus 40 watts breaks the `CHECK` rule. The database refuses it, so the bad value never reaches the table.", "why": "The rule lives in the database, so it protects the data whichever app, script or person sends the row.", "expect": "error" }, { "say": "**Answer.** A question in SQL: how many watts per room? The database works out the answer from the rows it holds.", "expect": "ok" }], "quiz": [{ "q": "Lamps: kitchen 9 W, hall 5 W, kitchen 12 W. What does `SELECT room, sum(watts) FROM lamps GROUP BY room ORDER BY room` return?", "opts": ["hall 5, kitchen 21", "kitchen 9, hall 5, kitchen 12", "26"], "a": 0, "why": "The database adds up the watts per room and sorts the rooms by name: one row per room.", "run": "CREATE TABLE lamps (lamp_id integer PRIMARY KEY, room text NOT NULL, watts integer NOT NULL CHECK (watts > 0));\nINSERT INTO lamps VALUES (1, 'kitchen', 9), (2, 'hall', 5), (3, 'kitchen', 12);\nSELECT room, sum(watts) FROM lamps GROUP BY room ORDER BY room;\n", "rows": [["hall", "5"], ["kitchen", "21"]] }, { "q": "Why does the database refuse a lamp with -40 watts, when a spreadsheet would take it?", "opts": ["The table has the rule CHECK (watts > 0), and the database checks it on every write", "Negative numbers cannot be stored in an integer column", "The room 'study' does not exist yet"], "a": 0, "why": "Rules written into the table are enforced for every program that writes to it. An integer column can hold -40; the CHECK rule is what says no.", "run": "CREATE TABLE lamps (lamp_id integer PRIMARY KEY, room text NOT NULL, watts integer NOT NULL CHECK (watts > 0));\nINSERT INTO lamps VALUES (4, 'study', -40);\n", "error": "violates check constraint" }] }, "tables-rows-columns": { "id": "tables-rows-columns", "title": "Tables, rows and columns", "mistake": "Relying on the order rows happen to come back in. A table is a set of rows; only ORDER BY promises an order.", "sim": "script", "keywords": ["table", "row", "column", "record", "field", "tuple"], "setup": "", "sql": "CREATE TABLE trains (\n  train_no   integer PRIMARY KEY,\n  origin     text NOT NULL,\n  destination text NOT NULL,\n  departs    time NOT NULL\n);\nINSERT INTO trains VALUES (101, 'Porto', 'Lisbon', '07:15');\nINSERT INTO trains VALUES (205, 'Lisbon', 'Faro', '09:40');\nINSERT INTO trains VALUES (318, 'Porto', 'Braga', '10:05');\nALTER TABLE trains ADD COLUMN platform integer;\nUPDATE trains SET platform = 4 WHERE train_no = 101;\nSELECT origin, destination FROM trains;\n", "what": "A table holds one kind of thing, such as trains. Each **row** is one of those things (one train). Each **column** is one fact that every row has (where it leaves from, when it departs), and every value in a column has the same type.", "need": "Giving every row the same columns is what lets the database check, sort, filter and combine data reliably. You always know that a train has a departure time, and that it is a time.", "analogy": "A timetable on a station wall. The headings across the top are the columns; each line below is one train, a row; and you can read down a column to compare every train's departure time.", "how": ["`CREATE TABLE` names the table and lists its columns with their types.", "`INSERT` adds rows; each row supplies a value for each column (or NULL where allowed).", "`ALTER TABLE … ADD COLUMN` adds a new column to every row at once; existing rows get NULL.", "`SELECT` reads rows back, with any columns you choose, in any order you ask for."], "takeaways": ["A table is a set of rows that all have the same columns.", "A column has one type; PostgreSQL refuses values that are not of that type.", "Rows have no built-in order. Ask with `ORDER BY` when order matters.", "Adding a column changes every row: existing rows get NULL unless you give a default."], "play": "SELECT *\nFROM products\nLIMIT 5;", "play_ds": "shop", "steps": [{ "say": "The table is created with four columns. It has a shape but no rows yet.", "expect": "ok" }, { "say": "One row: one train, with a value for every column.", "expect": "ok" }, { "say": "A second row. Same columns, different values.", "expect": "ok" }, { "say": "A third train. The table now has three rows and four columns.", "expect": "ok" }, { "say": "A new column, `platform`, is added to every row at once. Nobody has said which platform yet, so every row holds NULL there.", "expect": "ok" }, { "pre": "Train 101 gets its platform. The row is found by its key.", "say": "One cell changes: train 101's platform is now 4. The other rows still have no platform.", "expect": "ok" }, { "say": "`SELECT` reads the rows back with only the two columns asked for. The table itself is unchanged.", "expect": "ok" }], "quiz": [{ "q": "After `ALTER TABLE trains ADD COLUMN platform integer` and setting platform 4 for train 101 only, what does `SELECT train_no, platform FROM trains ORDER BY train_no` show?", "opts": ["101: 4, 205: NULL, 318: NULL", "101: 4, 205: 0, 318: 0", "Only train 101"], "a": 0, "why": "A new column starts as NULL (no value) in every existing row. Only the row you updated has a platform.", "run": "CREATE TABLE trains (train_no integer PRIMARY KEY, origin text NOT NULL, destination text NOT NULL, departs time NOT NULL);\nINSERT INTO trains VALUES (101, 'Porto', 'Lisbon', '07:15'), (205, 'Lisbon', 'Faro', '09:40'), (318, 'Porto', 'Braga', '10:05');\nALTER TABLE trains ADD COLUMN platform integer;\nUPDATE trains SET platform = 4 WHERE train_no = 101;\nSELECT train_no, platform FROM trains ORDER BY train_no;\n", "rows": [["101", "4"], ["205", "NULL"], ["318", "NULL"]] }, { "q": "Does a table give its rows back in the order they were inserted?", "opts": ["Not reliably: without ORDER BY the order is not promised", "Yes, always", "Yes, always sorted by the primary key"], "a": 0, "why": "A table is a set of rows. Small tables often come back in insert order, but updates, deletes and plans can change it. Only ORDER BY promises an order." }] }, "data-types": { "id": "data-types", "title": "Data types", "sim": "script", "keywords": ["integer", "numeric", "text", "varchar", "date", "timestamp", "boolean", "type"], "setup": "CREATE TABLE tickets (\n  ticket_id  integer PRIMARY KEY,\n  seat       varchar(3) NOT NULL,\n  price      numeric(6,2) NOT NULL,\n  travel_on  date NOT NULL,\n  refundable boolean NOT NULL DEFAULT false\n);\n", "sql": "INSERT INTO tickets VALUES (1, '12A', 49.999, '2026-03-14', true);\nINSERT INTO tickets VALUES (2, '7C', 'cheap', '2026-03-14', false);\nINSERT INTO tickets VALUES (3, '102B', 30, '2026-03-15', false);\nINSERT INTO tickets VALUES (4, '3F', 30, '2026-02-30', false);\nINSERT INTO tickets (ticket_id, seat, price, travel_on) VALUES (5, '9D', 12.5, '2026-03-16');\nSELECT ticket_id, price * 2 AS two_tickets, travel_on + 7 AS week_later FROM tickets;\n", "what": "Every column has a data type: whole numbers (`integer`), exact decimals (`numeric`), text (`text`, `varchar(n)`), dates and times (`date`, `timestamp`), true or false (`boolean`) and more. PostgreSQL checks every value against its column's type.", "need": "Types catch mistakes at the door ('cheap' is not a price, 30 February is not a date) and they make the data useful: you can add 7 days to a date or total prices exactly, which you can't do reliably with text.", "analogy": "The boxes on a paper form. The date of birth box only accepts a date, the age box only a number; a clerk hands back the form if you write 'soon' in the age box.", "how": ["PostgreSQL converts each incoming value to its column's type, or refuses the row if it can't.", "`numeric(6,2)` keeps 6 digits with 2 after the point and rounds to fit: 49.999 becomes 50.00.", "`varchar(3)` refuses text longer than 3 characters.", "Dates are checked as real calendar dates, and date arithmetic works: `date + 7` is a week later."], "takeaways": ["Choose `numeric` for money: it is exact, unlike `real` and `double precision`.", "Use `date` or `timestamp` for dates, never text, so they sort and compare correctly.", "A value that can't be converted is refused with error 22P02 (or 22008 for an impossible date).", "`DEFAULT` fills a column you leave out of an INSERT."], "mistake": "Storing dates as text like '03/04/2026'. Text sorts letter by letter, so '10/01' comes before '9/12', and nobody can tell whether 03/04 means March or April.", "play": "SELECT order_id, ordered_at, ordered_at::date AS day, ordered_at + interval '3 days' AS ship_by\nFROM orders\nLIMIT 5;", "play_ds": "shop", "steps": [{ "say": "Every value fits its column. The price 49.999 has three decimal places, so `numeric(6,2)` rounds it to 50.00.", "why": "numeric keeps exactly the precision you declare: money never drifts by fractions of a cent.", "expect": "ok" }, { "say": "'cheap' cannot be turned into a number, so the whole row is refused.", "expect": "error" }, { "say": "Seat '102B' has four characters; `varchar(3)` allows three. Refused.", "expect": "error" }, { "say": "There is no 30 February. PostgreSQL checks dates against the real calendar.", "expect": "error" }, { "say": "`refundable` is left out, so its `DEFAULT false` fills it in.", "expect": "ok" }, { "say": "Types make arithmetic meaningful: a price doubles exactly, and adding 7 to a date gives the date a week later.", "expect": "ok" }], "quiz": [{ "q": "price is `numeric(6,2)`. What is stored when you insert 49.999?", "opts": ["50.00", "49.99", "An error: too many decimals"], "a": 0, "why": "numeric(6,2) keeps two decimals and rounds the rest, so 49.999 becomes 50.00. It does not cut the digits off.", "run": "INSERT INTO tickets VALUES (1, '12A', 49.999, '2026-03-14', true);\nSELECT price FROM tickets;\n", "rows": [["50.00"]] }, { "q": "Why is `INSERT INTO tickets VALUES (4, '3F', 30, '2026-02-30', false)` refused?", "opts": ["February 30 is not a real date, and a date column checks that", "Seat codes must be exactly three characters", "30 is not a valid price"], "a": 0, "why": "A date column only takes real calendar dates. Text would have accepted '2026-02-30' without a word.", "run": "INSERT INTO tickets VALUES (4, '3F', 30, '2026-02-30', false);\n", "error": "out of range" }] }, "foreign-keys": { "id": "foreign-keys", "title": "Foreign keys: rows that point at rows", "sim": "script", "links": true, "keywords": ["fk", "references", "referential integrity", "parent", "child"], "setup": "CREATE TABLE authors (\n  author_id integer PRIMARY KEY,\n  name      text NOT NULL\n);\nINSERT INTO authors VALUES (1, 'Wisława'), (2, 'Kazuo'), (3, 'Chimamanda');\n", "sql": "CREATE TABLE poems (\n  poem_id    integer PRIMARY KEY,\n  title      text NOT NULL,\n  author_id  integer NOT NULL REFERENCES authors(author_id)\n);\nINSERT INTO poems VALUES (10, 'Under one small star', 1);\nINSERT INTO poems VALUES (11, 'Clouds', 1);\nINSERT INTO poems VALUES (12, 'The remains', 2);\nINSERT INTO poems VALUES (13, 'Lost letter', 7);\nDELETE FROM authors WHERE author_id = 1;\nDELETE FROM authors WHERE author_id = 3;\n", "what": "A foreign key is a column whose value must match the primary key of a row in another table. `poems.author_id REFERENCES authors(author_id)` means every poem must point at an author who exists.", "need": "Without it, a poem could name author 7 when there is no author 7, or an author could be deleted while their poems still point at them. Data like that quietly breaks every report built on it.", "analogy": "A library card's member number. The library only lends a book to a member number that exists on its member list, and won't delete a member who still has books out.", "how": ["The referring table (the child) holds a copy of the other table's (the parent's) key.", "On every INSERT or UPDATE of the child, PostgreSQL checks the parent row exists.", "On every DELETE of a parent, PostgreSQL checks no child still points at it.", "`ON DELETE CASCADE` or `ON DELETE SET NULL` change that last rule when you want them to."], "takeaways": ["A foreign key value must exist as a key in the parent table (or be NULL, if the column allows it).", "The database refuses orphans: rows pointing at nothing.", "By default a parent with children can't be deleted (error 23503).", "Foreign keys are how tables are joined back together in queries."], "mistake": "Leaving foreign keys out to 'keep things flexible'. Orphan rows appear the first time an app has a bug, and every join over them silently loses data.", "play": "SELECT o.order_id, c.full_name\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nLIMIT 10;", "play_ds": "shop", "steps": [{ "say": "`poems` is created with `author_id REFERENCES authors(author_id)`: each poem must point at an author that exists.", "expect": "ok" }, { "say": "A poem by author 1. PostgreSQL finds author 1 and accepts it. The line shows the link.", "expect": "ok" }, { "say": "A second poem by the same author. Many poems can point at one author.", "expect": "ok" }, { "say": "A poem by author 2.", "expect": "ok" }, { "say": "This poem names author 7. There is no author 7, so the row would point at nothing. Refused.", "expect": "error" }, { "pre": "Now try to delete author 1, who still has two poems.", "say": "Refused: two poems still point at author 1. Deleting the author would leave them pointing at nothing.", "expect": "error" }, { "pre": "Author 3 has no poems.", "say": "Nothing points at author 3, so the delete is allowed.", "expect": "ok" }], "quiz": [{ "q": "Poems 10, 11 and 12 point at authors 1, 1 and 2; poem 13 tries author 7, who does not exist. How many poems are in the table afterwards?", "opts": ["3: the poem for author 7 is refused", "4: the database stores it anyway", "0: one bad row undoes them all"], "a": 0, "why": "Each INSERT is checked on its own. The three with real authors are stored; the one pointing at a missing author is refused.", "run": "CREATE TABLE poems (poem_id integer PRIMARY KEY, title text NOT NULL, author_id integer NOT NULL REFERENCES authors(author_id));\nINSERT INTO poems VALUES (10, 'Under one small star', 1);\nINSERT INTO poems VALUES (11, 'Clouds', 1);\nINSERT INTO poems VALUES (12, 'The remains', 2);\nSELECT count(*) FROM poems;\n", "rows": [["3"]] }, { "q": "Why does `DELETE FROM authors WHERE author_id = 1` fail, while deleting author 3 works?", "opts": ["Poems still point at author 1; author 3 has none", "Author 1 was inserted first", "Authors can never be deleted"], "a": 0, "why": "Deleting author 1 would leave poems pointing at nobody, so the foreign key refuses it. Author 3 has no poems, so nothing would be orphaned.", "run": "CREATE TABLE poems (poem_id integer PRIMARY KEY, title text NOT NULL, author_id integer NOT NULL REFERENCES authors(author_id));\nINSERT INTO poems VALUES (10, 'Under one small star', 1);\nDELETE FROM authors WHERE author_id = 1;\n", "error": "violates foreign key constraint" }] }, "unique-constraints": { "id": "unique-constraints", "title": "Unique constraints", "sim": "script", "keywords": ["unique", "duplicate", "constraint", "natural key"], "setup": "CREATE TABLE players (\n  player_id  integer PRIMARY KEY,\n  username   text NOT NULL UNIQUE,\n  email      text UNIQUE,\n  team       text\n);\nINSERT INTO players VALUES (1, 'quietfox', 'fox@example.com', 'red'), (2, 'tidepool', NULL, 'blue');\n", "sql": "INSERT INTO players VALUES (3, 'kiteflyer', 'kite@example.com', 'red');\nINSERT INTO players VALUES (4, 'quietfox', 'other@example.com', 'blue');\nINSERT INTO players VALUES (5, 'saltmarsh', NULL, 'blue');\nUPDATE players SET email = 'fox@example.com' WHERE player_id = 3;\nALTER TABLE players ADD CONSTRAINT one_name_per_team UNIQUE (team, player_id);\n", "what": "A `UNIQUE` constraint says no two rows may have the same value in a column (or the same combination in several columns). Unlike a primary key, a table can have many, and the columns may allow NULL.", "need": "Some facts must never repeat even though they aren't the row's id: a username, an email address, a seat on a flight. The database is the only place that can guarantee it, even when two sign-ups arrive in the same millisecond.", "analogy": "Seat numbers in a theatre. Each ticket has its own ticket number (the primary key), but the box office also refuses to sell seat F12 twice for the same show.", "how": ["PostgreSQL builds an index for each unique constraint.", "Before writing a value, it looks the value up in that index; if it is there, the write is refused with error 23505.", "NULL is never equal to anything, so several rows may hold NULL in a unique column.", "A unique constraint on (a, b) allows a repeat of a or of b, but not of the pair."], "takeaways": ["`UNIQUE` stops duplicates in a column that is not the primary key.", "Several NULLs are allowed in a unique column (add `NOT NULL` if that is wrong for you).", "UPDATEs are checked too, not only INSERTs.", "A multi-column unique constraint applies to the combination."], "mistake": "Checking for a duplicate in app code (SELECT, then INSERT if none). Two requests can both see 'none' and both insert. Only a unique constraint closes that gap.", "play": "SELECT email, count(*)\nFROM customers\nGROUP BY email\nHAVING count(*) > 1;", "play_ds": "shop", "steps": [{ "say": "A new player with a new username and email. Both unique checks pass.", "expect": "ok" }, { "say": "'quietfox' is already taken. The unique index on `username` finds it, and the row is refused.", "expect": "error" }, { "say": "A second player with no email. NULL means 'unknown', and two unknowns are never treated as equal, so this is allowed.", "why": "That's why a unique column can hold many NULLs. Add NOT NULL when every row must have a value.", "expect": "ok" }, { "pre": "Player 3 tries to change their email to one player 1 already uses.", "say": "Refused. Unique constraints check UPDATEs as well as INSERTs.", "expect": "error" }, { "say": "A constraint can cover several columns. Adding it checks every existing row; they all pass, so it is accepted.", "expect": "ok" }], "quiz": [{ "q": "Player 2 already has no email (NULL). After inserting player 5, also with email NULL, how many players have no email?", "opts": ["2: NULLs never clash with each other", "1: the second NULL is refused", "0"], "a": 0, "why": "UNIQUE compares values, and NULL means unknown, so two NULLs are not duplicates. (PostgreSQL can be told otherwise with NULLS NOT DISTINCT.)", "run": "INSERT INTO players VALUES (5, 'saltmarsh', NULL, 'blue');\nSELECT count(*) FROM players WHERE email IS NULL;\n", "rows": [["2"]] }, { "q": "`INSERT INTO players VALUES (4, 'quietfox', 'other@example.com', 'blue')` fails. Which rule stops it?", "opts": ["username is UNIQUE and quietfox is taken", "player_id 4 already exists", "team must be unique"], "a": 0, "why": "quietfox already belongs to player 1, and username has a UNIQUE constraint. The id, email and team are all fine.", "run": "INSERT INTO players VALUES (4, 'quietfox', 'other@example.com', 'blue');\n", "error": "duplicate key value violates unique constraint" }] }, "composite-keys": { "id": "composite-keys", "title": "Composite keys", "mistake": "Giving a link table only its own id as the key and no rule on the pair. Then the same student can be enrolled in the same course twice.", "sim": "script", "links": true, "keywords": ["composite", "compound key", "multi-column", "junction"], "setup": "CREATE TABLE students (student_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE courses (course_code text PRIMARY KEY, title text NOT NULL);\nINSERT INTO students VALUES (1, 'Asha'), (2, 'Bo'), (3, 'Cyd');\nINSERT INTO courses VALUES ('DB1', 'Databases'), ('ST2', 'Statistics');\n", "sql": "CREATE TABLE enrolments (\n  student_id   integer REFERENCES students(student_id),\n  course_code  text REFERENCES courses(course_code),\n  grade        text,\n  PRIMARY KEY (student_id, course_code)\n);\nINSERT INTO enrolments VALUES (1, 'DB1', 'A'), (1, 'ST2', NULL), (2, 'DB1', 'B');\nINSERT INTO enrolments VALUES (1, 'DB1', 'C');\nINSERT INTO enrolments VALUES (3, 'ST2', NULL);\n", "what": "A composite key is a primary key made of two or more columns together. No single column has to be unique; the combination does.", "need": "Some rows are only identified by a pair of things. One student takes many courses and one course has many students, but a student is enrolled in a given course once.", "analogy": "A seat in a stadium is identified by row and seat number together. There are many seat 7s and many row Ks, but only one seat K7.", "how": ["`PRIMARY KEY (student_id, course_code)` declares the key over both columns.", "Each column may repeat on its own; the pair may not.", "Neither part may be NULL, because both are part of the primary key.", "Each part is often also a foreign key, pointing at its own table."], "takeaways": ["A composite key is unique as a combination, not column by column.", "It's the natural key of a junction table, which links two tables many-to-many.", "Every column in a primary key is automatically NOT NULL.", "Order matters for the key's index: (student_id, course_code) helps lookups by student first."], "play": "SELECT order_id, product_id, quantity\nFROM order_items\nWHERE order_id = 12;", "play_ds": "shop", "steps": [{ "say": "`enrolments` links students to courses. Its key is the pair (student, course). Each part also points at its own table.", "expect": "ok" }, { "say": "Three enrolments. Student 1 appears twice and DB1 appears twice, but no pair repeats. Follow the lines: each enrolment points at one student and one course.", "expect": "ok" }, { "say": "Student 1 in DB1 again. That exact pair already exists, so the row is refused, even though the grade is different.", "expect": "error" }, { "say": "Cyd joins Statistics: a new pair, accepted.", "expect": "ok" }], "quiz": [{ "q": "After `INSERT INTO enrolments VALUES (1, 'DB1', 'A'), (1, 'ST2', NULL), (2, 'DB1', 'B')`, how many enrolments does student 1 have?", "opts": ["2", "1: a student can appear only once", "3"], "a": 0, "why": "The key is the pair (student_id, course_code). Student 1 may appear in many rows as long as each course is different.", "run": "CREATE TABLE enrolments (student_id integer REFERENCES students(student_id), course_code text REFERENCES courses(course_code), grade text, PRIMARY KEY (student_id, course_code));\nINSERT INTO enrolments VALUES (1, 'DB1', 'A'), (1, 'ST2', NULL), (2, 'DB1', 'B');\nSELECT count(*) FROM enrolments WHERE student_id = 1;\n", "rows": [["2"]] }, { "q": "Why is `(1, 'DB1', 'C')` refused when `(1, 'ST2', NULL)` was fine?", "opts": ["The pair (1, DB1) already exists; the key is the pair, not each column alone", "Student 1 already has a grade", "Grades must be unique"], "a": 0, "why": "A composite key makes the combination unique. Student 1 with ST2 is a new pair; student 1 with DB1 is a repeat.", "run": "CREATE TABLE enrolments (student_id integer REFERENCES students(student_id), course_code text REFERENCES courses(course_code), grade text, PRIMARY KEY (student_id, course_code));\nINSERT INTO enrolments VALUES (1, 'DB1', 'A');\nINSERT INTO enrolments VALUES (1, 'DB1', 'C');\n", "error": "duplicate key value violates unique constraint" }] }, "relationships": { "id": "relationships", "title": "Relationships: one-to-one, one-to-many, many-to-many", "sim": "script", "links": true, "keywords": ["one-to-many", "many-to-many", "one-to-one", "junction table", "cardinality", "er"], "setup": "CREATE TABLE people (person_id integer PRIMARY KEY, name text NOT NULL);\nINSERT INTO people VALUES (1, 'Amara'), (2, 'Bastian'), (3, 'Chiara');\n", "sql": "CREATE TABLE passports (\n  passport_no  text PRIMARY KEY,\n  person_id    integer NOT NULL UNIQUE REFERENCES people(person_id)\n);\nINSERT INTO passports VALUES ('P-881', 1), ('P-302', 2);\nCREATE TABLE phones (\n  phone_id   integer PRIMARY KEY,\n  person_id  integer NOT NULL REFERENCES people(person_id),\n  number     text NOT NULL\n);\nINSERT INTO phones VALUES (1, 1, '555-0101'), (2, 1, '555-0177'), (3, 3, '555-0143');\nCREATE TABLE clubs (club_id integer PRIMARY KEY, name text NOT NULL);\nINSERT INTO clubs VALUES (10, 'Chess'), (11, 'Rowing');\nCREATE TABLE memberships (\n  person_id  integer REFERENCES people(person_id),\n  club_id    integer REFERENCES clubs(club_id),\n  PRIMARY KEY (person_id, club_id)\n);\nINSERT INTO memberships VALUES (1, 10), (2, 10), (2, 11), (3, 11);\n", "what": "Tables relate to each other in three ways. **One-to-one**: each person has at most one passport. **One-to-many**: a person has many phones. **Many-to-many**: people join many clubs, and clubs have many people, so a third table records each pairing.", "need": "Getting the relationship right decides where the foreign key goes. Put it in the wrong place and you either can't store real data (a second phone) or you store contradictions.", "analogy": "A family tree drawn on paper: one person has one birth certificate, one parent has many children, and cousins belong to many families at once, so you draw a separate line for every link.", "how": ["One-to-many: the foreign key goes on the 'many' side (each phone names its person).", "One-to-one: a foreign key that is also UNIQUE, so no person can have two passports.", "Many-to-many: a junction table holds one row per pair, with a foreign key to each side.", "The junction table's primary key is usually the pair itself."], "takeaways": ["One-to-many is the most common: the child row stores the parent's key.", "UNIQUE on a foreign key turns one-to-many into one-to-one.", "Many-to-many always needs a junction table.", "Draw the lines before you create the tables."], "mistake": "Storing many-to-many in one column, like `clubs = 'Chess,Rowing'`. The database can't check the values, join on them or count them properly.", "play": "SELECT e.full_name, p.name AS project, a.role\nFROM assignments a\nJOIN employees e ON e.emp_id = a.emp_id\nJOIN projects p ON p.project_id = a.project_id\nORDER BY p.name;", "play_ds": "staff", "steps": [{ "say": "**One-to-one.** `passports.person_id` is a foreign key and also UNIQUE: a passport belongs to one person, and a person can't have two.", "expect": "ok" }, { "say": "Amara and Bastian get passports. Each line goes from one passport to one person.", "expect": "ok" }, { "say": "**One-to-many.** `phones.person_id` is a foreign key without UNIQUE, so one person can own many phones.", "expect": "ok" }, { "say": "Amara has two phones and Chiara one. Two lines meet at Amara: that's the 'many' side.", "expect": "ok" }, { "say": "**Many-to-many** needs a third table. First the clubs.", "expect": "ok" }, { "say": "The clubs exist, but nothing links them to people yet.", "expect": "ok" }, { "say": "`memberships` is the junction table: one row per (person, club) pair, with a foreign key to each side.", "expect": "ok" }, { "say": "Bastian is in two clubs and Chess has two members. Every pairing is its own row, with two lines out of it.", "expect": "ok" }], "quiz": [{ "q": "Amara (person 1) has two phone rows. What does `SELECT count(*) FROM phones WHERE person_id = 1` return?", "opts": ["2: one person, many phones", "1: each person has one phone", "0"], "a": 0, "why": "phones.person_id is a plain foreign key with no UNIQUE, so many phone rows may point at the same person: one-to-many.", "run": "CREATE TABLE phones (phone_id integer PRIMARY KEY, person_id integer NOT NULL REFERENCES people(person_id), number text NOT NULL);\nINSERT INTO phones VALUES (1, 1, '555-0101'), (2, 1, '555-0177'), (3, 3, '555-0143');\nSELECT count(*) FROM phones WHERE person_id = 1;\n", "rows": [["2"]] }, { "q": "Why does `passports.person_id` have UNIQUE as well as REFERENCES?", "opts": ["UNIQUE makes it one-to-one: a person can have at most one passport row", "REFERENCES only works on unique columns", "It makes inserts faster"], "a": 0, "why": "REFERENCES says the person must exist; UNIQUE says each person appears once. Together they make one-to-one, so a second passport for person 1 is refused.", "run": "CREATE TABLE passports (passport_no text PRIMARY KEY, person_id integer NOT NULL UNIQUE REFERENCES people(person_id));\nINSERT INTO passports VALUES ('P-881', 1);\nINSERT INTO passports VALUES ('P-999', 1);\n", "error": "duplicate key value violates unique constraint" }] }, "schemas": { "id": "schemas", "title": "Database schemas", "mistake": "Forgetting where search_path points, then reading or creating a table in the wrong schema. In scripts that matter, write the schema name: sales.tickets.", "sim": "script", "keywords": ["schema", "namespace", "search_path", "public"], "setup": "", "sql": "CREATE SCHEMA sales;\nCREATE SCHEMA support;\nCREATE TABLE sales.tickets (ticket_id integer PRIMARY KEY, amount numeric(8,2) NOT NULL);\nCREATE TABLE support.tickets (ticket_id integer PRIMARY KEY, problem text NOT NULL);\nINSERT INTO sales.tickets VALUES (1, 120.00), (2, 45.50);\nINSERT INTO support.tickets VALUES (1, 'Login fails');\nSET search_path TO support;\nSELECT * FROM tickets;\n", "what": "A schema is a named folder inside a database that holds tables (and other objects). Two schemas can each have a table called `tickets` without clashing. Every PostgreSQL database starts with a schema called `public`.", "need": "Large systems have hundreds of tables owned by different teams. Schemas group them, avoid name clashes, and let you grant access to one team's tables at a time.", "analogy": "Folders on a computer. Two folders can each contain a file called notes.txt; you tell them apart by the folder name, sales/notes.txt and support/notes.txt.", "how": ["`CREATE SCHEMA sales` makes a new namespace.", "`sales.tickets` names a table inside it; the schema name comes first.", "Unqualified names are looked up along the `search_path`, which starts with `public` by default.", "The word schema is also used for the overall design of a database (its tables and keys). Here it means the namespace."], "takeaways": ["A schema is a namespace for tables inside one database.", "Fully qualified names look like `schema.table`.", "`search_path` decides which schema an unqualified name means.", "The Playground puts each practice dataset in its own schema: shop, bank, staff and more."], "play": "SELECT table_schema, table_name\nFROM information_schema.tables\nWHERE table_schema NOT IN ('pg_catalog', 'information_schema')\nORDER BY 1, 2;", "play_ds": "shop", "steps": [{ "say": "A schema called `sales`. It is empty for now.", "expect": "ok" }, { "say": "And a second schema, `support`.", "expect": "ok" }, { "say": "A `tickets` table inside `sales`.", "expect": "ok" }, { "say": "Another table also called `tickets`, inside `support`. No clash: their full names differ.", "expect": "ok" }, { "say": "Rows go into `sales.tickets`, named in full.", "expect": "ok" }, { "say": "And one row into `support.tickets`.", "expect": "ok" }, { "say": "Now unqualified names are looked up in `support` first.", "expect": "ok" }, { "say": "So plain `tickets` means `support.tickets`: one row, the login problem.", "expect": "ok" }], "quiz": [{ "q": "Both schemas have a table called tickets. What does `SELECT count(*) FROM sales.tickets` return?", "opts": ["2", "3: both tables together", "An error: the name is ambiguous"], "a": 0, "why": "sales.tickets names exactly one table. The schema name in front removes any doubt about which tickets you mean.", "run": "CREATE SCHEMA sales;\nCREATE SCHEMA support;\nCREATE TABLE sales.tickets (ticket_id integer PRIMARY KEY, amount numeric(8,2) NOT NULL);\nCREATE TABLE support.tickets (ticket_id integer PRIMARY KEY, problem text NOT NULL);\nINSERT INTO sales.tickets VALUES (1, 120.00), (2, 45.50);\nINSERT INTO support.tickets VALUES (1, 'Login fails');\nSELECT count(*) FROM sales.tickets;\n", "rows": [["2"]] }, { "q": "After `SET search_path TO support`, which table does `SELECT * FROM tickets` read?", "opts": ["support.tickets", "sales.tickets, because it was made first", "Both tables"], "a": 0, "why": "A name without a schema is looked up along the search_path, and now that path is just support.", "run": "CREATE SCHEMA sales;\nCREATE SCHEMA support;\nCREATE TABLE sales.tickets (ticket_id integer PRIMARY KEY, amount numeric(8,2) NOT NULL);\nCREATE TABLE support.tickets (ticket_id integer PRIMARY KEY, problem text NOT NULL);\nINSERT INTO support.tickets VALUES (1, 'Login fails');\nSET search_path TO support;\nSELECT problem FROM tickets;\n", "rows": [["Login fails"]] }] }, "select": { "id": "select", "title": "SELECT: choose the columns and compute new ones", "sim": "pipeline", "keywords": ["select", "columns", "alias", "expression", "projection"], "setup": "CREATE TABLE trips (\n  trip_id    integer PRIMARY KEY,\n  rider      text NOT NULL,\n  km         numeric(5,1) NOT NULL,\n  minutes    integer NOT NULL,\n  fare       numeric(6,2) NOT NULL\n);\nINSERT INTO trips VALUES (1, 'Dev', 4.2, 14, 8.90), (2, 'Elif', 12.8, 31, 21.40), (3, 'Hiro', 2.1, 9, 5.10),\n  (4, 'Ines', 7.5, 22, 13.30), (5, 'Jonah', 19.0, 44, 30.80), (6, 'Kavya', 1.4, 6, 4.20);\n", "sql": "SELECT rider,\n       km,\n       round(km / (minutes / 60.0), 1) AS km_per_hour,\n       fare * 0.9 AS member_fare\nFROM trips;\n", "what": "`SELECT` lists what each result row should contain: some of the table's columns, and new values computed from them, each optionally renamed with `AS`.", "need": "Tables often have many columns you don't need, and the number you want (a speed, a discounted price) is usually not stored but worked out from what is.", "analogy": "A recipe card written from a full cookbook page: you copy only the lines you need, and you work out the quantities for four people instead of eight.", "how": ["`FROM` supplies the rows; `SELECT` runs for each of them.", "Each item in the list becomes one column of the result.", "Expressions use the row's values: arithmetic, functions like `round`, text joining with `||`.", "`AS name` names a result column; without it PostgreSQL makes up a name such as `?column?`."], "takeaways": ["`SELECT` decides the columns of the result, not which rows (that's `WHERE`).", "`SELECT *` means every column, which is fine for exploring but fragile in app code.", "Computed columns are calculated per row as the query runs; nothing is stored.", "Name computed columns with `AS` so the result is readable."], "mistake": "Dividing two integers: `minutes / 60` is 0 for 14 minutes, because integer division drops the fraction. Write `minutes / 60.0` to get a decimal.", "play": "SELECT name, price, round(price * 1.2, 2) AS price_with_tax\nFROM products;", "play_ds": "shop", "say": { "select": "**SELECT** builds each result row: the rider and distance as they are, the speed worked out from km and minutes, and the fare after a 10% member discount." }, "quiz": [{ "q": "`SELECT minutes / 60 FROM trips` returns 0 for a 14-minute trip. Why?", "opts": ["Both are integers, so the division drops the fraction", "PostgreSQL rounds every result down", "The column is called minutes, not hours"], "a": 0, "why": "Integer divided by integer gives an integer in PostgreSQL. Make one side a decimal (`60.0`) or cast it: `minutes::numeric / 60`." }, { "q": "What does `SELECT rider, fare * 0.9 AS member_fare FROM trips WHERE trip_id = 1` return?", "opts": ["Dev | 8.010", "Dev | 8.90", "Dev | 8"], "a": 0, "why": "8.90 × 0.9 is worked out per row: 8.010. Multiplying two decimals adds their decimal places, so PostgreSQL shows three.", "run": "SELECT rider, fare * 0.9 AS member_fare FROM trips WHERE trip_id = 1;\n", "rows": [["Dev", "8.010"]] }] }, "insert": { "id": "insert", "title": "INSERT: add rows", "mistake": "Inserting without naming the columns (`INSERT INTO notes VALUES (...)`). When someone adds a column later, such INSERTs break or put values in the wrong place.", "sim": "script", "keywords": ["insert", "values", "returning", "default", "add row"], "setup": "CREATE TABLE notes (\n  note_id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  title      text NOT NULL,\n  pinned     boolean NOT NULL DEFAULT false,\n  created_on date NOT NULL DEFAULT '2026-05-01'\n);\nCREATE TABLE archive (title text NOT NULL, created_on date NOT NULL);\nINSERT INTO archive VALUES ('Old idea', '2025-11-02'), ('Shopping list', '2025-12-24');\n", "sql": "INSERT INTO notes (title) VALUES ('Call the plumber');\nINSERT INTO notes (title, pinned) VALUES ('Exam dates', true), ('Bike repair', false);\nINSERT INTO notes (pinned) VALUES (true);\nINSERT INTO notes (title, created_on) SELECT title, created_on FROM archive RETURNING note_id, title;\n", "what": "`INSERT INTO table (columns) VALUES (…)` adds new rows. You can insert one row, many rows at once, or every row a `SELECT` returns. Columns you leave out get their default.", "need": "Every piece of data in a database arrives through an INSERT, whether it's a sign-up, an order or a sensor reading.", "analogy": "Filling in a new line of a ledger. Some boxes fill themselves (the line number, today's date); you write the rest.", "how": ["Name the columns you are giving values for, in the order your values follow.", "Each row is checked against every rule (types, NOT NULL, keys, CHECKs) before it is stored.", "If any row in the statement fails, none of the statement's rows are stored.", "`RETURNING` sends back values the database filled in, such as the new id."], "takeaways": ["Always list the columns: the statement keeps working when someone adds a column later.", "Identity and DEFAULT columns fill themselves in.", "One INSERT can add many rows, and it's all or nothing.", "`INSERT … SELECT` copies rows from a query; `RETURNING` reports what was inserted."], "play": "INSERT INTO categories (category_id, name, parent_id)\nVALUES (11, 'Bathroom', 1)\nRETURNING *;", "play_ds": "shop", "steps": [{ "say": "Only the title is given. The identity column numbers the note, `pinned` takes its default `false`, and `created_on` its default date.", "expect": "ok" }, { "say": "Two rows in one statement, each with a title and a pinned flag. The ids keep counting.", "expect": "ok" }, { "say": "This row has no title, and `title` is NOT NULL. Refused, and the identity number it took is not given back.", "why": "Identity numbers are handed out before the row is checked, so gaps in ids are normal and harmless.", "expect": "error" }, { "say": "`INSERT … SELECT` copies every row of `archive` across. `RETURNING` reports the ids PostgreSQL gave them: note the gap left by the refused row.", "expect": "ok" }], "quiz": [{ "q": "What does `INSERT INTO notes (title) VALUES ('Call the plumber') RETURNING note_id, pinned, created_on` give back?", "opts": ["1, false, 2026-05-01", "NULL, NULL, NULL", "An error: pinned and created_on are missing"], "a": 0, "why": "Columns you leave out get their defaults: the identity counter starts at 1, pinned defaults to false and created_on to 2026-05-01.", "run": "INSERT INTO notes (title) VALUES ('Call the plumber') RETURNING note_id, pinned, created_on;\n", "rows": [["1", "false", "2026-05-01"]] }, { "q": "Why does `INSERT INTO notes (pinned) VALUES (true)` fail?", "opts": ["title is NOT NULL and has no default", "A new note cannot be pinned", "note_id must be given by hand"], "a": 0, "why": "Leaving title out means it gets its default, and it has none, so it would be NULL. NOT NULL refuses that.", "run": "INSERT INTO notes (pinned) VALUES (true);\n", "error": 'null value in column "title"' }] }, "update": { "id": "update", "title": "UPDATE: change rows", "sim": "script", "keywords": ["update", "set", "modify", "change"], "setup": "CREATE TABLE rooms (\n  room_no   integer PRIMARY KEY,\n  floor     integer NOT NULL,\n  beds      integer NOT NULL,\n  rate      numeric(6,2) NOT NULL CHECK (rate > 0),\n  status    text NOT NULL DEFAULT 'free'\n);\nINSERT INTO rooms VALUES (101, 1, 2, 80.00, 'free'), (102, 1, 1, 60.00, 'taken'), (201, 2, 2, 95.00, 'free'),\n  (202, 2, 3, 120.00, 'cleaning'), (301, 3, 2, 99.00, 'free');\n", "sql": "UPDATE rooms SET status = 'taken' WHERE room_no = 201;\nUPDATE rooms SET rate = rate * 1.10 WHERE floor = 1;\nUPDATE rooms SET rate = rate - 200 WHERE room_no = 301;\nUPDATE rooms SET status = 'free', beds = beds + 1 WHERE status = 'cleaning';\n", "what": "`UPDATE table SET column = value WHERE test` changes values in the rows that pass the test. The new value can be computed from the old one, like `rate * 1.10`.", "need": "Data changes: a room is booked, prices go up, a balance moves. UPDATE changes the existing row instead of adding a new one.", "analogy": "Correcting entries in a ledger with a pen: you find the right lines first, then write the new value over the old one in exactly those lines.", "how": ["The `WHERE` test picks the rows; without one, every row changes.", "`SET` lists each column and its new value; several columns can change at once.", "Expressions on the right use the row's old values.", "The new values are checked against every rule; if any row fails, nothing changes."], "takeaways": ["UPDATE changes rows in place; the WHERE decides which rows.", "`SET rate = rate * 1.10` computes from the old value.", "Forgetting WHERE updates every row. Run the WHERE as a SELECT first if unsure.", "A broken rule on any row cancels the whole statement."], "mistake": "Running `UPDATE rooms SET status = 'taken'` and meaning one room. Without WHERE it books the entire hotel.", "play": "BEGIN;\nUPDATE products SET price = price * 1.05 WHERE category_id = 2;\nSELECT name, price FROM products WHERE category_id = 2;\nROLLBACK;", "play_ds": "shop", "steps": [{ "pre": "`WHERE room_no = 201` matches exactly one room.", "say": "Room 201 is now taken. One cell changed.", "expect": "ok" }, { "pre": "`WHERE floor = 1` matches both first-floor rooms.", "say": "Both rates rise by 10%, each computed from its own old rate.", "expect": "ok" }, { "pre": "Room 301's rate would become 99 minus 200.", "say": "A negative rate breaks `CHECK (rate > 0)`. Refused: the rate stays as it was.", "expect": "error" }, { "pre": "Rooms being cleaned get ready and gain an extra bed.", "say": "Two columns change in one statement for every matching row.", "expect": "ok" }], "quiz": [{ "q": "After `UPDATE rooms SET rate = rate * 1.10 WHERE floor = 1`, what are the rates of rooms 101 and 102?", "opts": ["88.00 and 66.00", "80.00 and 60.00", "Every room is 10% dearer"], "a": 0, "why": "Only rows on floor 1 match, and each new rate is worked out from that row's old rate: 80 × 1.10 and 60 × 1.10.", "run": "UPDATE rooms SET rate = rate * 1.10 WHERE floor = 1;\nSELECT room_no, rate FROM rooms WHERE floor = 1 ORDER BY room_no;\n", "rows": [["101", "88.00"], ["102", "66.00"]] }, { "q": "`UPDATE rooms SET rate = rate - 200 WHERE room_no = 301` would make the rate negative. What happens to room 301?", "opts": ["Nothing: the CHECK (rate > 0) refuses the whole statement", "Its rate becomes 0", "Its rate becomes -101"], "a": 0, "why": "An UPDATE that breaks a rule is refused completely; the row keeps its old value.", "run": "UPDATE rooms SET rate = rate - 200 WHERE room_no = 301;\n", "error": "violates check constraint" }] }, "delete": { "id": "delete", "title": "DELETE: remove rows", "sim": "script", "links": true, "keywords": ["delete", "remove", "cascade", "truncate"], "setup": "CREATE TABLE playlists (list_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE tracks (\n  track_id  integer PRIMARY KEY,\n  list_id   integer NOT NULL REFERENCES playlists(list_id) ON DELETE CASCADE,\n  title     text NOT NULL,\n  seconds   integer NOT NULL\n);\nINSERT INTO playlists VALUES (1, 'Morning'), (2, 'Focus'), (3, 'Road trip');\nINSERT INTO tracks VALUES (10, 1, 'Sunrise', 210), (11, 1, 'Coffee', 185), (12, 2, 'Deep work', 1800),\n  (13, 2, 'Rain', 600), (14, 3, 'Highway', 240), (15, 3, 'Detour', 35);\n", "sql": "DELETE FROM tracks WHERE seconds < 60;\nDELETE FROM tracks WHERE title = 'Nothing like this';\nDELETE FROM playlists WHERE name = 'Focus';\n", "what": "`DELETE FROM table WHERE test` removes the rows that pass the test. Without WHERE it removes every row (the table itself stays).", "need": "Mistakes, cancellations and expired data have to go. Deleting carefully also keeps related tables consistent.", "analogy": "Crossing lines out of a list: you decide which lines first, then remove exactly those.", "how": ["The `WHERE` test picks the rows to remove.", "PostgreSQL checks foreign keys: by default a row other rows point at can't be deleted.", "With `ON DELETE CASCADE`, deleting a parent also deletes the rows that point at it.", "A DELETE that matches nothing is not an error; it reports 0 rows."], "takeaways": ["DELETE removes rows; `DROP TABLE` removes the table itself.", "Foreign keys decide what happens to children: refuse, cascade or set NULL.", "Check what will go with a SELECT using the same WHERE first.", "Matching nothing is fine: DELETE 0."], "mistake": "Using ON DELETE CASCADE everywhere without thinking. Deleting one customer could silently delete years of their orders and invoices.", "play": "BEGIN;\nDELETE FROM reviews WHERE stars = 1 RETURNING *;\nROLLBACK;", "play_ds": "shop", "steps": [{ "pre": "Only one track is shorter than a minute.", "say": "The 35-second track is gone. Its playlist still has its other track.", "expect": "ok" }, { "say": "No track has that title. Nothing is deleted, and that's not an error: DELETE simply reports 0 rows.", "expect": "ok" }, { "pre": "Delete the Focus playlist. Two tracks point at it.", "say": "The playlist is gone, and because the foreign key says `ON DELETE CASCADE`, its two tracks went with it.", "why": "Without CASCADE, PostgreSQL would have refused, as it did in the foreign keys lesson.", "expect": "ok" }], "quiz": [{ "q": "After `DELETE FROM playlists WHERE name = 'Focus'`, how many tracks are left?", "opts": ["4: Focus's two tracks go with it", "6: tracks are a different table", "An error: tracks still point at Focus"], "a": 0, "why": "tracks.list_id says ON DELETE CASCADE, so deleting a playlist deletes its tracks too. Without CASCADE the delete would have been refused.", "run": "DELETE FROM playlists WHERE name = 'Focus';\nSELECT count(*) FROM tracks;\n", "rows": [["4"]] }, { "q": "`DELETE FROM tracks WHERE title = 'Nothing like this'` matches no row. What happens?", "opts": ["It succeeds and deletes 0 rows", "It fails with an error", "It deletes every track"], "a": 0, "why": "A WHERE that matches nothing is not an error; the statement simply reports DELETE 0.", "run": "DELETE FROM tracks WHERE title = 'Nothing like this';\nSELECT count(*) FROM tracks;\n", "rows": [["6"]] }] }, "order-by": { "id": "order-by", "title": "ORDER BY: sort the result", "mistake": "Sorting on a column with ties (Bo and Esi both ran 38.75) and expecting a fixed order. Add a second column, such as name, to break ties.", "sim": "pipeline", "keywords": ["sort", "order", "asc", "desc", "nulls first", "nulls last"], "setup": "CREATE TABLE runners (\n  bib       integer PRIMARY KEY,\n  name      text NOT NULL,\n  club      text NOT NULL,\n  minutes   numeric(5,2)\n);\nINSERT INTO runners VALUES (7, 'Asha', 'Harbour', 41.20), (12, 'Bo', 'Fell', 38.75), (3, 'Cyd', 'Harbour', NULL),\n  (21, 'Dag', 'Wyn', 44.10), (9, 'Esi', 'Fell', 38.75), (15, 'Finn', 'Wyn', 40.05), (4, 'Gaia', 'Harbour', 39.90);\n", "sql": "SELECT name, club, minutes\nFROM runners\nORDER BY minutes ASC NULLS LAST, name;\n", "what": "`ORDER BY` sorts the result rows by one or more expressions, each ascending (`ASC`, the default) or descending (`DESC`). Later keys break ties left by earlier ones.", "need": "Without ORDER BY, SQL promises no order at all: rows come back however the database happened to find them, and that can change from one run to the next.", "analogy": "Sorting race results: fastest time first, and when two runners tie, alphabetically by name.", "how": ["Sorting happens after `WHERE` and `SELECT`, near the very end.", "The first key decides the order; the second only matters between rows that tie on the first.", "NULLs sort last in ascending order by default; `NULLS FIRST` or `NULLS LAST` says where you want them.", "You can sort by a column, an expression, or a `SELECT` alias."], "takeaways": ["No ORDER BY means no guaranteed order.", "Add a second key to make ties predictable.", "`DESC` reverses one key, not the whole list.", "Say where NULLs go when it matters."], "play": "SELECT full_name, city, joined_on\nFROM customers\nORDER BY city NULLS FIRST, joined_on DESC;", "play_ds": "shop", "say": { "order": "**ORDER BY minutes ASC NULLS LAST, name**: rows slide into order, fastest first. Bo and Esi tie on 38.75, so name breaks the tie, and Cyd, with no time, goes last." }, "quiz": [{ "q": "`ORDER BY club, minutes DESC` sorts how?", "opts": ["Clubs A to Z, and inside each club the slowest first", "Everything descending", "Minutes descending, then clubs"], "a": 0, "why": "Each key has its own direction. `club` has none, so it's ascending; `DESC` applies only to minutes, which orders runners within each club." }, { "q": "Cyd has no time (NULL). Where does Cyd appear in `SELECT name FROM runners ORDER BY minutes, name`?", "opts": ["Last", "First", "Not at all"], "a": 0, "why": "When sorting ascending, PostgreSQL puts NULL after every value. Write NULLS FIRST if you want it at the top.", "run": "SELECT name FROM runners ORDER BY minutes, name;\n", "rows": [["Bo"], ["Esi"], ["Gaia"], ["Finn"], ["Asha"], ["Dag"], ["Cyd"]] }] }, "limit-offset": { "id": "limit-offset", "title": "LIMIT and OFFSET: pages of results", "sim": "pipeline", "keywords": ["limit", "offset", "pagination", "top n", "paging"], "setup": "CREATE TABLE posts (\n  post_id   integer PRIMARY KEY,\n  author    text NOT NULL,\n  likes     integer NOT NULL\n);\nINSERT INTO posts VALUES (1, 'ama', 14), (2, 'ben', 3), (3, 'cy', 57), (4, 'dag', 22), (5, 'eun', 9),\n  (6, 'fay', 41), (7, 'gus', 30), (8, 'hed', 5), (9, 'ivo', 18), (10, 'jia', 61);\n", "sql": "SELECT post_id, author, likes\nFROM posts\nORDER BY likes DESC\nLIMIT 3 OFFSET 3;\n", "what": "`LIMIT n` keeps at most n rows of the result; `OFFSET m` skips the first m rows before that. Together they return one page of a sorted list.", "need": "A feed with ten thousand posts shows twenty at a time. LIMIT keeps the answer small; OFFSET moves to the next page.", "analogy": "Reading a ranked list in pages of three: page two means skip the first three entries, then read the next three.", "how": ["The whole result is built and sorted first.", "OFFSET skips rows from the top of the sorted result.", "LIMIT keeps the next rows, up to its number.", "Without ORDER BY the rows skipped and kept are unpredictable."], "takeaways": ["Always pair LIMIT and OFFSET with ORDER BY.", "OFFSET still reads the rows it skips, so very deep pages get slower.", "For deep paging, 'keyset' paging (`WHERE likes < last_seen ORDER BY likes DESC LIMIT 20`) stays fast.", "`LIMIT 1` with ORDER BY is the usual way to ask for the single top row."], "mistake": "Paging without ORDER BY. Rows can shift between pages, so users see some posts twice and others never.", "play": "SELECT product_id, name, price\nFROM products\nORDER BY price DESC\nLIMIT 5 OFFSET 5;", "play_ds": "shop", "quiz": [{ "q": "Most liked first, 3 per page: what does page 2 (`LIMIT 3 OFFSET 3`) show?", "opts": ["gus, dag, ivo", "jia, cy, fay", "dag, ivo, ama"], "a": 0, "why": "Sorted by likes: jia 61, cy 57, fay 41 fill page 1. OFFSET 3 skips them, so page 2 is gus 30, dag 22, ivo 18.", "run": "SELECT author FROM posts ORDER BY likes DESC LIMIT 3 OFFSET 3;\n", "rows": [["gus"], ["dag"], ["ivo"]] }, { "q": "Why does a page deep in the list, say OFFSET 50000, get slow?", "opts": ["The database still finds and throws away every row before the page", "OFFSET is done by the app, not the database", "It does not get slower"], "a": 0, "why": "OFFSET n means produce n rows and skip them. For deep pages, remember the last value seen and ask for rows after it instead (keyset paging)." }] }, "distinct": { "id": "distinct", "title": "DISTINCT: remove duplicate rows", "sim": "pipeline", "keywords": ["distinct", "unique values", "duplicates", "dedupe"], "setup": "CREATE TABLE visits (\n  visit_id  integer PRIMARY KEY,\n  city      text NOT NULL,\n  country   text NOT NULL,\n  year      integer NOT NULL\n);\nINSERT INTO visits VALUES (1, 'Kyoto', 'Japan', 2023), (2, 'Lima', 'Peru', 2024), (3, 'Kyoto', 'Japan', 2025),\n  (4, 'Osaka', 'Japan', 2025), (5, 'Lima', 'Peru', 2024), (6, 'Cusco', 'Peru', 2024), (7, 'Osaka', 'Japan', 2025);\n", "sql": "SELECT DISTINCT city, country\nFROM visits\nORDER BY country, city;\n", "what": "`SELECT DISTINCT` removes result rows that are exact copies of another result row. It compares whole rows: every selected column together.", "need": "'Which cities have we visited?' wants each city once, however many visits there were.", "analogy": "Collecting stamps from a stack of postcards: you keep one stamp of each design and put the repeats aside.", "how": ["DISTINCT runs after SELECT has built the result columns.", "Two rows are duplicates only if every selected column matches.", "NULLs count as equal to each other for DISTINCT.", "Sorting or hashing finds the duplicates, so DISTINCT costs extra work on big results."], "takeaways": ["DISTINCT applies to the whole selected row, not one column.", "Adding a column to the SELECT list can make 'duplicates' distinct again.", "If you need a count per value, use GROUP BY instead.", "Use it when duplicates are real; don't use it to hide a join that multiplies rows."], "mistake": "Adding DISTINCT to make a wrong join 'look right'. The extra rows are a sign the join condition is missing something.", "play": "SELECT DISTINCT city\nFROM customers\nORDER BY city;", "play_ds": "shop", "quiz": [{ "q": "What does `SELECT DISTINCT country FROM visits ORDER BY country` return?", "opts": ["Japan, Peru", "Seven rows, one per visit", "Japan, Japan, Peru"], "a": 0, "why": "DISTINCT keeps one copy of each different row. With only the country column, there are two different rows.", "run": "SELECT DISTINCT country FROM visits ORDER BY country;\n", "rows": [["Japan"], ["Peru"]] }, { "q": "In `SELECT DISTINCT city, year FROM visits`, are Kyoto 2023 and Kyoto 2025 one row or two?", "opts": ["Two: DISTINCT compares whole rows, and the years differ", "One: DISTINCT works on the first column", "None: both are removed as duplicates"], "a": 0, "why": "DISTINCT looks at all the selected columns together. Rows count as duplicates only if every column matches.", "run": "SELECT count(*) FROM (SELECT DISTINCT city, year FROM visits) AS d WHERE city = 'Kyoto';\n", "rows": [["2"]] }] }, "null-handling": { "id": "null-handling", "title": "NULL: the missing value", "sim": "pipeline", "keywords": ["null", "is null", "coalesce", "unknown", "three-valued logic"], "setup": "CREATE TABLE guests (\n  guest_id   integer PRIMARY KEY,\n  name       text NOT NULL,\n  diet       text,\n  plus_ones  integer\n);\nINSERT INTO guests VALUES (1, 'Adele', 'vegan', 1), (2, 'Bilal', NULL, 0), (3, 'Corin', 'none', 2),\n  (4, 'Dana', NULL, NULL), (5, 'Emeka', 'gluten-free', 1), (6, 'Fern', 'vegan', NULL);\n", "sql": "SELECT name, diet, coalesce(plus_ones, 0) AS bringing\nFROM guests\nWHERE diet <> 'vegan';\n", "what": "NULL means 'no value known'. It isn't zero or an empty string. Any comparison with NULL, even `NULL = NULL`, gives UNKNOWN, and `WHERE` only keeps rows where the test is TRUE.", "need": "Real data has gaps: a guest who hasn't told you their diet. Treating that gap as a value would give wrong answers; SQL makes you handle it on purpose.", "analogy": "A form with a box left blank. You can't say the guest is 'not vegan' just because the box is empty; you simply don't know.", "how": ["`diet <> 'vegan'` is TRUE for 'none', FALSE for 'vegan', and UNKNOWN for NULL.", "WHERE drops UNKNOWN rows just like FALSE ones.", "Test for missing values with `IS NULL` and `IS NOT NULL`, never `= NULL`.", "`coalesce(x, fallback)` replaces NULL with a value you choose."], "takeaways": ["NULL is unknown, not zero or empty.", "Comparisons with NULL are UNKNOWN, and WHERE keeps only TRUE.", "Use `IS NULL`, `IS NOT NULL` or `IS DISTINCT FROM` to handle NULL on purpose.", "Aggregates such as `sum` and `avg` skip NULLs; `count(*)` counts rows, `count(col)` counts non-NULL values."], "mistake": "Writing `WHERE diet = NULL`. It never matches anything, because `= NULL` is always UNKNOWN. Write `WHERE diet IS NULL`.", "edit_say": "Try `WHERE diet <> 'vegan' OR diet IS NULL`, or `WHERE diet IS DISTINCT FROM 'vegan'`, and watch Bilal and Dana come back.", "play": "SELECT full_name, city\nFROM customers\nWHERE city IS NULL;", "play_ds": "shop", "say": { "where": "**WHERE diet <> 'vegan'**: Adele is vegan, so the test is FALSE and she stays behind.", "where_why": "Watch Bilal and Dana: they have no diet recorded, so the test is UNKNOWN, and WHERE drops them too." }, "quiz": [{ "q": "What does `SELECT count(diet) FROM guests` return for this table?", "opts": ["6", "4", "2"], "a": 1, "why": "`count(column)` counts only non-NULL values. Bilal and Dana have NULL diets, so 4 of the 6 are counted. `count(*)` would return 6." }, { "q": "Which test finds the guests whose diet is unknown?", "opts": ["`diet = NULL`", "`diet IS NULL`", "`diet = ''`"], "a": 1, "why": "`= NULL` is always UNKNOWN, so it matches nothing. An empty string is a real value, not a missing one." }] }, "aggregates": { "id": "aggregates", "title": "Aggregates: count, sum, avg, min, max", "sim": "query", "keywords": ["count", "sum", "avg", "average", "min", "max", "aggregate", "total"], "setup": "CREATE TABLE deliveries (\n  trip_id   integer PRIMARY KEY,\n  driver    text NOT NULL,\n  km        numeric(5,1) NOT NULL,\n  tip       numeric(5,2)\n);\nINSERT INTO deliveries VALUES\n  (1, 'Noor', 4.2, 2.00), (2, 'Ivo', 11.0, NULL), (3, 'Noor', 2.5, 1.50),\n  (4, 'Tam', 7.8, 3.00), (5, 'Ivo', 3.1, NULL), (6, 'Tam', 5.4, 0.50);\n", "sql": "SELECT count(*)   AS trips,\n       count(tip) AS tipped,\n       sum(km)    AS total_km,\n       max(tip)   AS best_tip\nFROM deliveries;\n", "what": "An aggregate function turns many rows into one value: `count` counts them, `sum` adds them up, `avg` takes the mean, and `min` and `max` find the smallest and largest.", "need": "Most questions about data are about totals, not single rows: how many orders today, how much money this month, what the highest score was.", "analogy": "Tipping out a jar of coins and writing one number on a sticky note: how many coins, or how much they come to. The coins are the rows; the note is the result.", "how": ["Without `GROUP BY`, all the rows that pass `WHERE` form one group.", "Each aggregate reads that group and gives back one value.", "So the result is exactly one row, even if the table is empty.", "Aggregates skip NULLs, except `count(*)`, which counts rows."], "takeaways": ["`count(*)` counts rows; `count(column)` counts only non-NULL values.", "`sum`, `avg`, `min` and `max` ignore NULLs.", "An aggregate over zero rows gives NULL (and `count` gives 0).", "You cannot mix an aggregate with a plain column unless you `GROUP BY` that column."], "mistake": "Expecting `count(tip)` to count trips. It counts only trips with a tip, because NULL tips are skipped: here 4 of 6.", "play": "SELECT count(*) AS orders, count(coupon) AS with_coupon\nFROM orders;", "play_ds": "shop", "say": { "group": "There is no **GROUP BY**, so all 6 trips go into **one group**. Every aggregate will read this one group." }, "quiz": [{ "q": "The table has 6 trips and 2 of them have a NULL tip. What does `count(tip)` return?", "opts": ["6", "4", "2"], "a": 1, "why": "`count(column)` skips NULLs, so it counts the 4 trips that have a tip. `count(*)` would give 6." }, { "q": "What does `SELECT sum(km) FROM deliveries WHERE driver = 'Zed'` return when Zed has no trips?", "opts": ["0", "One row with NULL", "No rows at all"], "a": 1, "why": "With no GROUP BY there is always exactly one result row. `sum` over zero rows is NULL; only `count` gives 0. Use `coalesce(sum(km), 0)` if you want 0." }] }, "group-by": { "id": "group-by", "title": "GROUP BY: one summary row per group", "sim": "query", "keywords": ["group", "grouping", "summary", "per", "each"], "setup": "CREATE TABLE loans (\n  loan_id   integer PRIMARY KEY,\n  branch    text NOT NULL,\n  genre     text NOT NULL,\n  days      integer NOT NULL\n);\nINSERT INTO loans VALUES\n  (1, 'Riverside', 'crime', 14), (2, 'Hilltop', 'poetry', 7), (3, 'Riverside', 'travel', 21),\n  (4, 'Old Town', 'crime', 10), (5, 'Hilltop', 'crime', 14), (6, 'Riverside', 'poetry', 3),\n  (7, 'Old Town', 'travel', 12), (8, 'Riverside', 'crime', 9);\n", "sql": "SELECT branch,\n       count(*)  AS loans,\n       sum(days) AS total_days\nFROM loans\nGROUP BY branch\nORDER BY loans DESC, branch;\n", "what": "`GROUP BY` sorts rows into groups that share the same value, then gives one result row per group. Aggregates in the `SELECT` list are worked out separately for each group.", "need": '"How many loans per branch?" is one question with one answer per branch. Without grouping you would need a separate query for every branch.', "analogy": "Sorting a pile of post into pigeonholes by street, then writing on each pigeonhole how many letters it holds.", "how": ["`WHERE` runs first and drops single rows.", "Rows with the same value in the `GROUP BY` columns go into the same group.", "Each group becomes one row: the grouped values plus the aggregates over that group.", "Every column in `SELECT` must be grouped or inside an aggregate."], "takeaways": ["One result row per distinct group value.", "Columns in `SELECT` must be in `GROUP BY` or inside an aggregate.", "NULLs in a grouping column form their own group.", "`ORDER BY` sorts the summary rows, not the original rows."], "mistake": "Writing `SELECT branch, genre, count(*) ... GROUP BY branch`. PostgreSQL refuses: a branch has several genres, so there is no single genre to show for the group.", "play": "SELECT status, count(*) AS orders\nFROM orders\nGROUP BY status\nORDER BY orders DESC;", "play_ds": "shop", "quiz": [{ "q": "What does `GROUP BY branch, genre` group by?", "opts": ["Each branch, then separately each genre", "Each pair of branch and genre that occurs", "Only the first column"], "a": 1, "why": "Rows go together only when they match on every listed column, so you get one group per (branch, genre) pair, such as (Riverside, crime)." }, { "q": "What does `SELECT branch, count(*) FROM loans GROUP BY branch ORDER BY branch` return?", "opts": ["Hilltop 2, Old Town 2, Riverside 4", "Eight rows, one per loan", "Riverside 4 only"], "a": 0, "why": "GROUP BY makes one row per branch, and count(*) counts the loans that fell into each group.", "run": "SELECT branch, count(*) FROM loans GROUP BY branch ORDER BY branch;\n", "rows": [["Hilltop", "2"], ["Old Town", "2"], ["Riverside", "4"]] }] }, "having": { "id": "having", "title": "HAVING: filter the groups", "sim": "query", "keywords": ["having", "filter groups", "aggregate condition"], "setup": "CREATE TABLE sales (\n  sale_id   integer PRIMARY KEY,\n  barista   text NOT NULL,\n  drink     text NOT NULL,\n  price     numeric(4,2) NOT NULL\n);\nINSERT INTO sales VALUES\n  (1, 'Mo', 'flat white', 3.40), (2, 'Ana', 'tea', 2.10), (3, 'Mo', 'mocha', 3.90),\n  (4, 'Jun', 'latte', 3.60), (5, 'Ana', 'latte', 3.60), (6, 'Mo', 'tea', 2.10),\n  (7, 'Ana', 'mocha', 3.90), (8, 'Jun', 'tea', 2.10), (9, 'Ana', 'flat white', 3.40);\n", "sql": "SELECT barista,\n       count(*)   AS drinks,\n       sum(price) AS takings\nFROM sales\nGROUP BY barista\nHAVING count(*) >= 3\nORDER BY takings DESC;\n", "what": "`HAVING` is a test on whole groups. It runs after `GROUP BY` has built the groups and worked out their aggregates, and keeps only the groups that pass.", "need": '"Baristas who made at least three drinks" is a question about each group\'s total. `WHERE` cannot ask it, because when `WHERE` runs the totals do not exist yet.', "analogy": "A teacher marking whole teams, not single players: only teams with at least three members get through to the final.", "how": ["`WHERE` filters single rows before grouping.", "`GROUP BY` builds the groups and the aggregates.", "`HAVING` tests each group, usually with an aggregate, and drops the ones that fail.", "Then `SELECT` and `ORDER BY` shape what is left."], "takeaways": ["`WHERE` filters rows; `HAVING` filters groups.", "`HAVING` can use aggregates like `count(*)` and `sum(price)`.", "Put conditions on plain columns in `WHERE`: fewer rows to group is faster.", "`HAVING` runs before `SELECT`, so in PostgreSQL it cannot use a `SELECT` alias."], "mistake": "Writing `WHERE count(*) >= 3`. PostgreSQL says aggregate functions are not allowed in WHERE: WHERE looks at one row at a time, and a single row has no count.", "play": "SELECT product_id, count(*) AS reviews, round(avg(stars), 1) AS avg_stars\nFROM reviews\nGROUP BY product_id\nHAVING count(*) >= 4\nORDER BY reviews DESC;", "play_ds": "shop", "quiz": [{ "q": "Where should `drink <> 'tea'` go if you only want to count drinks that are not tea?", "opts": ["In WHERE, so tea rows are dropped before grouping", "In HAVING, after grouping", "Either: they always give the same answer"], "a": 0, "why": "It is a test on single rows, so it belongs in WHERE. In HAVING it would be an error, because `drink` is neither grouped nor aggregated." }, { "q": "Mo served 3 drinks, Ana 4 and Jun 2. Which baristas does the lesson's query (HAVING count(*) >= 3, most takings first) return?", "opts": ["Ana, then Mo", "Ana, Mo and Jun", "Only Ana"], "a": 0, "why": "HAVING drops whole groups after they are counted. Jun's group has 2 rows, so it goes; Ana took 13.00 and Mo 9.40.", "run": "SELECT barista FROM sales GROUP BY barista HAVING count(*) >= 3 ORDER BY sum(price) DESC;\n", "rows": [["Ana"], ["Mo"]] }] }, "inner-join": { "id": "inner-join", "title": "INNER JOIN: rows that match on both sides", "sim": "query", "keywords": ["join", "inner join", "match", "combine tables", "on"], "setup": "CREATE TABLE bands (\n  band_id   integer PRIMARY KEY,\n  name      text NOT NULL,\n  city      text NOT NULL\n);\nCREATE TABLE gigs (\n  gig_id    integer PRIMARY KEY,\n  band_id   integer REFERENCES bands,\n  venue     text NOT NULL,\n  tickets   integer NOT NULL\n);\nINSERT INTO bands VALUES (1, 'Paper Kites', 'Leeds'), (2, 'Low Tide', 'Cardiff'), (3, 'Moth Choir', 'Derby'), (4, 'Sundial', 'Leeds');\nINSERT INTO gigs VALUES (10, 1, 'The Vault', 180), (11, 3, 'Old Mill', 95), (12, 1, 'Corn Hall', 240), (13, NULL, 'Open mic night', 60), (14, 4, 'The Vault', 150);\n", "sql": "SELECT b.name, g.venue, g.tickets\nFROM bands b\nJOIN gigs g ON g.band_id = b.band_id\nORDER BY g.tickets DESC;\n", "what": "`JOIN … ON` combines two tables. PostgreSQL pairs rows from both sides and keeps a pair only when the `ON` test is true. Plain `JOIN` means `INNER JOIN`: rows without a partner are left out.", "need": "Good tables keep each fact in one place: bands in one table, gigs in another. To list gigs with band names you have to put them back together.", "analogy": "Matching socks from two baskets: you hold up each sock from the first basket and look for its partner in the second. Socks with no partner stay out of the drawer.", "how": ["PostgreSQL takes a row from the first table.", "It compares it with rows of the second table using the `ON` test.", "Every pair that passes becomes one combined row, so one band with two gigs gives two rows.", "Rows that match nothing are dropped. That is what makes it an inner join."], "takeaways": ["`ON` says how rows match, usually a foreign key equal to a primary key.", "One row can match many, and the result repeats it once per match.", "Unmatched rows disappear: Low Tide and the open mic night are not in the result.", "Name every column with its table alias (`b.name`) so it is clear where it comes from."], "mistake": "Forgetting the `ON` condition (or writing one that is always true). Every row then pairs with every other row: 4 bands × 5 gigs = 20 rows of nonsense.", "play": "SELECT c.full_name, o.order_id, o.status\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nORDER BY o.order_id\nLIMIT 10;", "play_ds": "shop", "say": { "row": "**Paper Kites** (band_id 1) is checked against every gig. Two gigs have band_id 1, so two combined rows are made: one band row can match many." }, "quiz": [{ "q": "Low Tide has no gigs. Where does it appear in the result of the INNER JOIN?", "opts": ["Once, with NULL gig columns", "Nowhere", "Once per gig in the table"], "a": 1, "why": "An inner join keeps only pairs that pass the ON test. Low Tide has no pair, so it is left out. A LEFT JOIN would keep it with NULLs." }, { "q": "How many rows does the lesson's INNER JOIN of bands and gigs return?", "opts": ["4: one per gig that has a band", "5: one per gig", "8: every band with every gig"], "a": 0, "why": "Gig 13 has no band (NULL), so it matches nothing and drops out; Low Tide has no gigs and drops out too. Four pairs match.", "run": "SELECT count(*) FROM bands b JOIN gigs g ON g.band_id = b.band_id;\n", "rows": [["4"]] }] }, "left-join": { "id": "left-join", "title": "LEFT JOIN: keep every row on the left", "sim": "query", "keywords": ["left join", "left outer join", "outer join", "missing", "unmatched"], "setup": "CREATE TABLE bands (\n  band_id   integer PRIMARY KEY,\n  name      text NOT NULL,\n  city      text NOT NULL\n);\nCREATE TABLE gigs (\n  gig_id    integer PRIMARY KEY,\n  band_id   integer REFERENCES bands,\n  venue     text NOT NULL,\n  tickets   integer NOT NULL\n);\nINSERT INTO bands VALUES (1, 'Paper Kites', 'Leeds'), (2, 'Low Tide', 'Cardiff'), (3, 'Moth Choir', 'Derby'), (4, 'Sundial', 'Leeds');\nINSERT INTO gigs VALUES (10, 1, 'The Vault', 180), (11, 3, 'Old Mill', 95), (12, 1, 'Corn Hall', 240), (13, NULL, 'Open mic night', 60), (14, 4, 'The Vault', 150);\n", "sql": "SELECT b.name, g.venue, g.tickets\nFROM bands b\nLEFT JOIN gigs g ON g.band_id = b.band_id\nORDER BY b.name, g.venue;\n", "what": "`LEFT JOIN` works like an inner join, but every row of the left table is kept. When a left row has no match, it still appears once, with NULL in every column from the right table.", "need": '"List every band and its gigs, including bands with none" is a very common question. An inner join would quietly drop the bands with no gigs.', "analogy": "A class register with homework marks: every pupil is listed, and pupils who handed nothing in get an empty box instead of vanishing from the list.", "how": ["Each left row is compared with the right table, exactly as in an inner join.", "Matches become combined rows.", "A left row with no match is kept once, padded with NULLs on the right.", "Right rows that match nothing are still dropped."], "takeaways": ["The left table is the one written before `LEFT JOIN`.", "Unmatched left rows get NULL in every right column.", "`WHERE right_col IS NULL` finds the left rows with no match.", "A test on the right table in `WHERE` can undo the LEFT JOIN; put it in `ON` instead."], "mistake": "Adding `WHERE g.tickets > 100`. The padded rows have NULL tickets, NULL > 100 is unknown, and WHERE drops them, so the result looks like an inner join again. Put the test in the ON clause to keep every band.", "play": "SELECT p.name, r.stars\nFROM products p\nLEFT JOIN reviews r ON r.product_id = p.product_id\nORDER BY r.stars NULLS FIRST, p.name\nLIMIT 10;", "play_ds": "shop", "quiz": [{ "q": "How do you list only the bands that have no gigs?", "opts": ["`... LEFT JOIN gigs g ON ... WHERE g.gig_id IS NULL`", "`... JOIN gigs g ON ... WHERE g.gig_id IS NULL`", "`... LEFT JOIN gigs g ON ... WHERE g.gig_id = NULL`"], "a": 0, "why": "The LEFT JOIN keeps unmatched bands with NULL gig columns, and `IS NULL` picks exactly those. An inner join never has them, and `= NULL` is never true." }, { "q": "How many rows does the lesson's LEFT JOIN (bands on the left) return?", "opts": ["5: Low Tide appears once, with NULL gig columns", "4: only the bands with gigs", "8"], "a": 0, "why": "Paper Kites has two gigs, Moth Choir and Sundial one each, and Low Tide is kept once with NULLs because it is on the left.", "run": "SELECT count(*) FROM bands b LEFT JOIN gigs g ON g.band_id = b.band_id;\n", "rows": [["5"]] }] }, "right-join": { "id": "right-join", "title": "RIGHT JOIN: keep every row on the right", "sim": "query", "keywords": ["right join", "right outer join", "outer join"], "setup": "CREATE TABLE bands (\n  band_id   integer PRIMARY KEY,\n  name      text NOT NULL,\n  city      text NOT NULL\n);\nCREATE TABLE gigs (\n  gig_id    integer PRIMARY KEY,\n  band_id   integer REFERENCES bands,\n  venue     text NOT NULL,\n  tickets   integer NOT NULL\n);\nINSERT INTO bands VALUES (1, 'Paper Kites', 'Leeds'), (2, 'Low Tide', 'Cardiff'), (3, 'Moth Choir', 'Derby'), (4, 'Sundial', 'Leeds');\nINSERT INTO gigs VALUES (10, 1, 'The Vault', 180), (11, 3, 'Old Mill', 95), (12, 1, 'Corn Hall', 240), (13, NULL, 'Open mic night', 60), (14, 4, 'The Vault', 150);\n", "sql": "SELECT b.name, g.venue, g.tickets\nFROM bands b\nRIGHT JOIN gigs g ON g.band_id = b.band_id\nORDER BY g.tickets DESC;\n", "what": "`RIGHT JOIN` is the mirror of `LEFT JOIN`: every row of the right table (the one after `RIGHT JOIN`) is kept, and right rows with no match get NULL in the left table's columns.", "need": "Here we want every gig, even the open mic night that has no band. The gigs table is written second, so a right join keeps all of it.", "analogy": "The same class register, read from the other side: every piece of homework is listed, even one with no name on it.", "how": ["Pairs are matched with the `ON` test as usual.", "Matches become combined rows.", "After that, each right row that matched nothing is added once, with NULLs on the left.", "Left rows with no match are dropped."], "takeaways": ["`a RIGHT JOIN b` gives the same rows as `b LEFT JOIN a`.", "Most people swap the tables and write LEFT JOIN, because it reads more easily.", "Unmatched right rows get NULL in every left column.", "Low Tide, a band with no gigs, is not in this result."], "mistake": "Thinking RIGHT JOIN keeps both sides. It keeps only the right side's unmatched rows; FULL JOIN keeps both.", "play": "SELECT p.name AS product, r.stars\nFROM reviews r\nRIGHT JOIN products p ON p.product_id = r.product_id\nORDER BY r.stars NULLS FIRST\nLIMIT 10;", "play_ds": "shop", "quiz": [{ "q": "Which query returns the same rows as `bands b RIGHT JOIN gigs g ON g.band_id = b.band_id`?", "opts": ["`gigs g LEFT JOIN bands b ON g.band_id = b.band_id`", "`bands b LEFT JOIN gigs g ON g.band_id = b.band_id`", "`bands b JOIN gigs g ON g.band_id = b.band_id`"], "a": 0, "why": "Swapping the tables and the direction keeps the same side whole: every gig is kept either way. Only the column order in `SELECT *` would differ." }, { "q": "In the RIGHT JOIN, what band name does the Open mic night get?", "opts": ["NULL", "The row is left out", "Paper Kites"], "a": 0, "why": "Every gig on the right is kept. The open mic has no band, so the band columns are NULL.", "run": "SELECT b.name FROM bands b RIGHT JOIN gigs g ON g.band_id = b.band_id WHERE g.venue = 'Open mic night';\n", "rows": [["NULL"]] }] }, "full-outer-join": { "id": "full-outer-join", "title": "FULL OUTER JOIN: keep both sides", "sim": "query", "keywords": ["full join", "full outer join", "outer join", "compare lists", "reconcile"], "setup": "CREATE TABLE pantry (\n  item      text PRIMARY KEY,\n  qty       integer NOT NULL\n);\nCREATE TABLE shopping_list (\n  item      text PRIMARY KEY,\n  need      integer NOT NULL\n);\nINSERT INTO pantry VALUES ('rice', 2), ('lentils', 1), ('oats', 3), ('honey', 1);\nINSERT INTO shopping_list VALUES ('oats', 1), ('eggs', 12), ('rice', 1), ('lemons', 4);\n", "sql": "SELECT p.item AS in_pantry, s.item AS on_list, p.qty, s.need\nFROM pantry p\nFULL JOIN shopping_list s ON s.item = p.item;\n", "what": "`FULL JOIN` (or `FULL OUTER JOIN`) keeps every row of both tables. Matching rows are combined; a row with no partner on either side appears once, with NULLs for the other side.", "need": "Comparing two lists, such as stock counted against stock expected, needs three answers at once: items on both lists, items only on the first, and items only on the second.", "analogy": "Laying two guest lists side by side: names on both, names only the bride wrote, and names only the groom wrote, all on one sheet.", "how": ["Rows are matched with the `ON` test.", "Matches become combined rows.", "Left rows with no match are kept with NULLs on the right.", "Right rows with no match are added with NULLs on the left."], "takeaways": ["FULL JOIN = LEFT JOIN rows + the unmatched rows of the right table.", "Look at which side is NULL to see where a row came from.", "`coalesce(p.item, s.item)` gives one name column for every row.", "PostgreSQL needs an equality-style ON test for FULL JOIN."], "mistake": "Filtering with `WHERE p.qty > 0` afterwards. Rows only on the shopping list have NULL qty and get dropped, which quietly turns the full join into something else.", "play": "SELECT w.code, s.sku, s.on_hand\nFROM warehouses w\nFULL JOIN stock s ON s.warehouse_id = w.warehouse_id\nORDER BY s.on_hand NULLS FIRST\nLIMIT 12;", "play_ds": "warehouse", "quiz": [{ "q": "In the result, how do you spot items you need to buy that you have none of?", "opts": ["`in_pantry` is NULL", "`on_list` is NULL", "Both are NULL"], "a": 0, "why": "Eggs and lemons are only on the shopping list, so the pantry side of their rows is NULL. Both sides are never NULL at once: every row comes from at least one table." }, { "q": "How many rows does the lesson's FULL JOIN of pantry and shopping_list return?", "opts": ["6", "4", "8"], "a": 0, "why": "Rice and oats match (2 rows), lentils and honey are only in the pantry (2), eggs and lemons only on the list (2).", "run": "SELECT count(*) FROM pantry p FULL JOIN shopping_list s ON s.item = p.item;\n", "rows": [["6"]] }] }, "cross-join": { "id": "cross-join", "title": "CROSS JOIN: every combination", "sim": "query", "keywords": ["cross join", "cartesian product", "combinations", "every pair"], "setup": "CREATE TABLE sizes (\n  size      text PRIMARY KEY\n);\nCREATE TABLE colours (\n  colour    text PRIMARY KEY\n);\nINSERT INTO sizes VALUES ('S'), ('M'), ('L');\nINSERT INTO colours VALUES ('teal'), ('rust'), ('sand');\n", "sql": "SELECT s.size, c.colour\nFROM sizes s\nCROSS JOIN colours c\nORDER BY c.colour, s.size;\n", "what": "`CROSS JOIN` pairs every row of one table with every row of the other, with no test at all. The result has (rows in the first) × (rows in the second) rows.", "need": "Sometimes you really do want every combination: every size in every colour for a T-shirt range, or every day paired with every room for a booking grid.", "analogy": 'A menu that says "any sauce with any pasta": three pastas and three sauces make nine dishes.', "how": ["PostgreSQL takes the first row of the left table.", "It pairs it with every row of the right table.", "It moves to the next left row and does the same.", "Nothing is filtered, so the result size is the product of the two table sizes."], "takeaways": ["No `ON` clause: every pair is kept.", "3 × 3 = 9 rows here; 1,000 × 1,000 would be a million.", "`FROM a, b` without a join test is also a cross join.", "Add a WHERE afterwards to filter combinations you don't want."], "mistake": "Writing `FROM orders, customers` and forgetting the WHERE that links them. That is an accidental cross join, and it usually shows up as a suspiciously huge result.", "play": "SELECT w.code, s.name AS supplier\nFROM warehouses w\nCROSS JOIN suppliers s\nORDER BY w.code, s.name;", "play_ds": "warehouse", "quiz": [{ "q": "A table with 4 rows is cross-joined with a table with 0 rows. How many rows come back?", "opts": ["4", "0", "1"], "a": 1, "why": "4 × 0 = 0. With nothing on one side there is nothing to pair with." }, { "q": "How many rows does `sizes CROSS JOIN colours` return?", "opts": ["9", "6", "3"], "a": 0, "why": "Every size is paired with every colour: 3 × 3.", "run": "SELECT count(*) FROM sizes CROSS JOIN colours;\n", "rows": [["9"]] }] }, "self-join": { "id": "self-join", "title": "Self join: a table joined to itself", "sim": "query", "keywords": ["self join", "hierarchy", "manager", "mentor", "alias"], "setup": "CREATE TABLE volunteers (\n  vol_id     integer PRIMARY KEY,\n  name       text NOT NULL,\n  mentor_id  integer REFERENCES volunteers\n);\nINSERT INTO volunteers VALUES\n  (1, 'Rhea', NULL), (2, 'Omar', 1), (3, 'Lise', 1), (4, 'Kofi', 2), (5, 'Wen', 2), (6, 'Bea', NULL);\n", "sql": "SELECT v.name AS volunteer, m.name AS mentor\nFROM volunteers v\nLEFT JOIN volunteers m ON m.vol_id = v.mentor_id\nORDER BY v.vol_id;\n", "what": "A self join joins a table to itself. You give the table two different aliases, and PostgreSQL treats them as two separate copies: here `v` for the volunteer and `m` for the mentor.", "need": "Some rows point at other rows of the same table: a volunteer's mentor is also a volunteer, a reply points at another post, a category has a parent category.", "analogy": "Holding two copies of the same phone list: you find a person on the first copy, read their mentor's number, and look that number up on the second copy.", "how": ["Write the table twice with different aliases.", "The `ON` test links a column of one copy (`v.mentor_id`) to the key of the other (`m.vol_id`).", "From then on it is an ordinary join.", "Use LEFT JOIN to keep rows whose pointer is NULL, such as volunteers with no mentor."], "takeaways": ["Aliases are required: without them PostgreSQL can't tell the two copies apart.", "Pick aliases that say each copy's role (`v`, `m`), not `a` and `b`.", "A self join follows one level of the hierarchy; a recursive CTE follows all of them.", "LEFT JOIN keeps the top of the tree, where the pointer is NULL."], "mistake": "Using an inner join here. Rhea and Bea have no mentor, so their mentor_id is NULL, the ON test is never true, and they vanish from the list.", "play": "SELECT e.full_name AS employee, m.full_name AS manager\nFROM employees e\nLEFT JOIN employees m ON m.emp_id = e.manager_id\nORDER BY m.full_name NULLS FIRST, e.full_name;", "play_ds": "staff", "quiz": [{ "q": "How would you list each mentor with how many volunteers they look after?", "opts": ["Join volunteers to itself, then GROUP BY the mentor and count", "Use DISTINCT on mentor_id", "A self join can't count"], "a": 0, "why": "`SELECT m.name, count(*) FROM volunteers v JOIN volunteers m ON m.vol_id = v.mentor_id GROUP BY m.name` joins each volunteer to their mentor, then counts the rows per mentor." }, { "q": "Who is Kofi's mentor in the lesson's result?", "opts": ["Omar", "Rhea", "NULL"], "a": 0, "why": "Kofi's mentor_id is 2, and the second copy of the table (m) finds vol_id 2: Omar.", "run": "SELECT m.name FROM volunteers v LEFT JOIN volunteers m ON m.vol_id = v.mentor_id WHERE v.name = 'Kofi';\n", "rows": [["Omar"]] }] }, "subqueries": { "id": "subqueries", "title": "Subqueries: a query inside a query", "sim": "query", "keywords": ["subquery", "nested query", "inner query", "scalar subquery", "in"], "setup": "CREATE TABLE rides (\n  ride_id   integer PRIMARY KEY,\n  rider     text NOT NULL,\n  km        numeric(5,1) NOT NULL\n);\nINSERT INTO rides VALUES\n  (1, 'Asa', 12.0), (2, 'Bree', 31.5), (3, 'Asa', 8.0), (4, 'Cato', 22.0), (5, 'Bree', 15.5), (6, 'Dima', 40.0);\n", "sql": "SELECT ride_id, rider, km\nFROM rides\nWHERE km > (SELECT avg(km) FROM rides)\nORDER BY km DESC;\n", "what": "A subquery is a complete `SELECT` written in brackets inside another query. PostgreSQL works it out and uses its answer like a value or a list.", "need": '"Rides longer than average" needs the average first. A subquery lets you ask both questions in one statement instead of copying a number by hand.', "analogy": 'Asking "who is taller than the class average?": first someone measures everyone and works out the average, then you compare each pupil with that one number.', "how": ["The query in brackets does not mention the outer row, so it runs once.", "Its answer here is one value: the average distance.", "The outer `WHERE` compares every ride with that value.", "A subquery that returns a list can be used with `IN`."], "takeaways": ["A subquery used with `>` or `=` must return one row and one column.", "Use `IN (SELECT …)` when it returns a list.", "A subquery that doesn't depend on the outer row runs once.", "A CTE (`WITH`) can name a subquery to make a long query easier to read."], "mistake": "Writing `WHERE km > avg(km)`. Aggregates aren't allowed in WHERE; the average has to come from its own query in brackets.", "play": "SELECT name, price\nFROM products\nWHERE price > (SELECT avg(price) FROM products)\nORDER BY price DESC;", "play_ds": "shop", "quiz": [{ "q": "What happens if the subquery after `km >` returns two rows?", "opts": ["PostgreSQL compares with both", "PostgreSQL raises an error", "It uses the first row"], "a": 1, "why": 'A comparison like `>` needs one value. If the subquery returns more than one row, PostgreSQL stops with "more than one row returned by a subquery used as an expression".' }, { "q": "The average ride is 21.5 km. Which riders does the lesson's query return, longest first?", "opts": ["Dima, Bree, Cato", "Dima, Bree", "Every rider"], "a": 0, "why": "The inner query runs once and gives 21.5. Rides of 40.0, 31.5 and 22.0 km are above it.", "run": "SELECT rider FROM rides WHERE km > (SELECT avg(km) FROM rides) ORDER BY km DESC;\n", "rows": [["Dima"], ["Bree"], ["Cato"]] }] }, "correlated-subqueries": { "id": "correlated-subqueries", "title": "Correlated subqueries: one inner answer per row", "sim": "query", "keywords": ["correlated subquery", "per row", "dependent subquery", "best per group"], "setup": "CREATE TABLE results (\n  entry_id  integer PRIMARY KEY,\n  athlete   text NOT NULL,\n  event     text NOT NULL,\n  seconds   numeric(6,2) NOT NULL\n);\nINSERT INTO results VALUES\n  (1, 'Ines', '100m', 12.40), (2, 'Joss', '100m', 11.95), (3, 'Kaya', '400m', 58.10),\n  (4, 'Lars', '400m', 55.70), (5, 'Mara', '100m', 12.05), (6, 'Nils', '400m', 57.30);\n", "sql": "SELECT athlete, event, seconds\nFROM results r\nWHERE seconds = (SELECT min(seconds)\n                 FROM results r2\n                 WHERE r2.event = r.event);\n", "what": "A correlated subquery mentions a column of the outer query (`r.event` here). Its answer depends on the outer row, so conceptually it runs again for every row.", "need": '"The fastest athlete in each event" compares each row with the best time of its own event, not one overall number.', "analogy": "Checking each runner's time against the record board for their own race: the 100m runners are compared with the 100m record, the 400m runners with the 400m record.", "how": ["PostgreSQL takes one outer row, say Ines in the 100m.", "It runs the inner query with `r.event = '100m'` and gets 11.95.", "The outer test compares Ines's 12.40 with 11.95: false.", "It moves to the next row and runs the inner query again for that row's event."], "takeaways": ["The inner query uses a value from the outer row.", "Give the two copies different aliases (`r`, `r2`).", "Correlated subqueries can be slow on big tables; PostgreSQL may rewrite them as joins.", "A window function or a join with a grouped subquery often answers the same question."], "mistake": "Forgetting the correlation (`WHERE r2.event = r.event`). The inner query then returns the fastest time of all events, and only one athlete is kept.", "play": "SELECT e.full_name, e.salary, e.dept_id\nFROM employees e\nWHERE e.salary > (SELECT avg(salary) FROM employees x WHERE x.dept_id = e.dept_id)\nORDER BY e.dept_id;", "play_ds": "staff", "quiz": [{ "q": "Two 400m athletes both run 55.70. What does the query return for the 400m?", "opts": ["Both of them", "Only the first one", "Neither"], "a": 0, "why": "The test is `seconds = min(seconds)` for that event, and it is true for both rows, so both are kept. Ties are kept, not broken." }, { "q": "Who does the lesson's query return?", "opts": ["Joss and Lars", "Only Joss", "Only Lars"], "a": 0, "why": "For each row the inner query finds the fastest time in that row's own event: Joss is fastest in the 100m, Lars in the 400m.", "run": "SELECT athlete FROM results r WHERE seconds = (SELECT min(seconds) FROM results r2 WHERE r2.event = r.event) ORDER BY event;\n", "rows": [["Joss"], ["Lars"]] }] }, "union": { "id": "union", "title": "UNION and UNION ALL: stack two results", "sim": "query", "keywords": ["union", "union all", "combine results", "stack", "append"], "setup": "CREATE TABLE newsletter (\n  email     text PRIMARY KEY\n);\nCREATE TABLE event_signups (\n  signup_id integer PRIMARY KEY,\n  email     text NOT NULL\n);\nINSERT INTO newsletter VALUES ('ada@mail.test'), ('bo@mail.test'), ('cy@mail.test');\nINSERT INTO event_signups VALUES (1, 'cy@mail.test'), (2, 'dee@mail.test'), (3, 'ada@mail.test'), (4, 'dee@mail.test');\n", "sql": "SELECT email FROM newsletter\nUNION\nSELECT email FROM event_signups\nORDER BY email;\n", "what": "`UNION` puts the rows of a second query under the rows of the first and removes duplicates. `UNION ALL` does the same but keeps every row, duplicates included.", "need": "One mailing list from two sign-up tables, without emailing the same person twice.", "analogy": "Pouring two bags of marbles into one jar. UNION then picks out any marble that is an exact twin of one already in the jar; UNION ALL keeps them all.", "how": ["Each query runs on its own.", "Both must have the same number of columns, with compatible types.", "UNION stacks the rows and drops exact copies; UNION ALL just stacks.", "`ORDER BY` at the very end sorts the combined result."], "takeaways": ["Column names come from the first query.", "UNION removes duplicates, which costs a sort or hash; UNION ALL is cheaper.", "Use UNION ALL when duplicates are impossible or wanted.", "INTERSECT keeps rows in both results; EXCEPT keeps rows only in the first."], "mistake": "Putting ORDER BY on the first query. ORDER BY belongs at the end and sorts the whole combined result.", "play": "SELECT city FROM customers WHERE city IS NOT NULL\nUNION\nSELECT 'Online'\nORDER BY city;", "play_ds": "shop", "quiz": [{ "q": "dee@mail.test signed up for the event twice. How many times is it in the UNION ALL result?", "opts": ["Once", "Twice", "Three times"], "a": 1, "why": "UNION ALL keeps every row from both queries. Dee appears twice in event_signups and not in newsletter, so twice in total. UNION would keep it once." }, { "q": "How many emails does the lesson's UNION return?", "opts": ["4", "7", "5"], "a": 0, "why": "UNION removes duplicates: ada, bo, cy and dee. UNION ALL would keep all 7 rows.", "run": "SELECT count(*) FROM (SELECT email FROM newsletter UNION SELECT email FROM event_signups) AS u;\n", "rows": [["4"]] }] }, "exists-in": { "id": "exists-in", "title": "EXISTS and IN: is there a match?", "sim": "query", "keywords": ["exists", "not exists", "in", "not in", "semi join", "anti join"], "setup": "CREATE TABLE authors (\n  author_id integer PRIMARY KEY,\n  name      text NOT NULL\n);\nCREATE TABLE books (\n  book_id   integer PRIMARY KEY,\n  author_id integer REFERENCES authors,\n  title     text NOT NULL\n);\nINSERT INTO authors VALUES (1, 'Wren Hale'), (2, 'Otto Brisk'), (3, 'Ama Sule'), (4, 'Pip Lowe');\nINSERT INTO books VALUES (10, 1, 'Salt Roads'), (11, 3, 'Night Ferry'), (12, 1, 'Paper Moons'), (13, NULL, 'Anonymous Verses');\n", "sql": "SELECT name\nFROM authors a\nWHERE EXISTS (SELECT 1\n              FROM books b\n              WHERE b.author_id = a.author_id);\n", "what": "`EXISTS (subquery)` is true when the subquery finds at least one row. `x IN (subquery)` is true when x equals one of the values the subquery returns.", "need": '"Authors who have written at least one book" is a yes-or-no question per author. A join would repeat Wren Hale once per book; EXISTS keeps each author once.', "analogy": "Checking whether a friend has any messages waiting: you don't count them or read them, you only need to know whether there is at least one.", "how": ["For each author, the inner query looks for books by that author.", "EXISTS only cares whether a row is found, so `SELECT 1` is enough.", "PostgreSQL can stop looking at the first match.", "`NOT EXISTS` keeps the authors with no books."], "takeaways": ["EXISTS returns each outer row at most once.", "What the subquery selects doesn't matter; `SELECT 1` is the custom.", "Prefer `NOT EXISTS` to `NOT IN` when the inner column can be NULL.", "`IN (SELECT …)` reads well for simple lists of values."], "mistake": "`WHERE author_id NOT IN (SELECT author_id FROM books)` returns nothing at all here, because the books list contains a NULL. `x NOT IN (…, NULL)` is never true. NOT EXISTS doesn't have this trap.", "play": "SELECT p.name\nFROM products p\nWHERE NOT EXISTS (SELECT 1 FROM reviews r WHERE r.product_id = p.product_id);", "play_ds": "shop", "quiz": [{ "q": "Why does `author_id NOT IN (SELECT author_id FROM books)` return no rows here?", "opts": ["One book's author_id is NULL, so every NOT IN test is UNKNOWN", "NOT IN only works on numbers", "Because Wren Hale has two books"], "a": 0, "why": "`4 NOT IN (1, 3, 1, NULL)` means 4<>1 AND 4<>3 AND 4<>1 AND 4<>NULL, and the last part is UNKNOWN, so the whole test is never TRUE." }, { "q": "Which authors does the lesson's EXISTS query return?", "opts": ["Ama Sule and Wren Hale", "All four authors", "Wren Hale twice, and Ama Sule"], "a": 0, "why": "EXISTS only asks whether at least one book matches, so Wren Hale appears once even with two books.", "run": "SELECT name FROM authors a WHERE EXISTS (SELECT 1 FROM books b WHERE b.author_id = a.author_id) ORDER BY name;\n", "rows": [["Ama Sule"], ["Wren Hale"]] }] }, "case": { "id": "case", "title": "CASE: if-then-else inside a query", "sim": "query", "keywords": ["case", "when", "then", "else", "conditional", "bucket", "label"], "setup": "CREATE TABLE parcels (\n  parcel_id integer PRIMARY KEY,\n  weight_kg numeric(5,2) NOT NULL\n);\nINSERT INTO parcels VALUES (1, 0.40), (2, 3.20), (3, 12.50), (4, 0.95), (5, 5.00), (6, 1.10);\n", "sql": "SELECT parcel_id, weight_kg,\n       CASE WHEN weight_kg < 1 THEN 'small'\n            WHEN weight_kg < 5 THEN 'medium'\n            ELSE 'large'\n       END AS size\nFROM parcels\nORDER BY weight_kg;\n", "what": "`CASE` picks a value by testing conditions in order: the first `WHEN` that is true gives its `THEN` value, and `ELSE` covers everything else.", "need": "Turning numbers into labels (small, medium, large), mapping codes to words, or counting only some rows in a total.", "analogy": "A sorting machine at a post office with three chutes: under 1 kg goes down the first, under 5 kg down the second, everything else down the third.", "how": ["PostgreSQL works out the CASE once for every row.", "It checks each WHEN from top to bottom.", "The first true one wins; later ones are not checked.", "With no match and no ELSE, the answer is NULL."], "takeaways": ["Order matters: put the narrowest test first.", "Without ELSE, unmatched rows get NULL.", "All THEN values should have the same type.", "`sum(CASE WHEN … THEN 1 ELSE 0 END)` counts rows that pass a test; `count(*) FILTER (WHERE …)` does it more neatly."], "mistake": "Putting `WHEN weight_kg < 5` before `WHEN weight_kg < 1`. Every light parcel then matches the first test and nothing is ever 'small'.", "play": "SELECT name, price,\n       CASE WHEN price < 20 THEN 'budget' WHEN price < 100 THEN 'standard' ELSE 'premium' END AS tier\nFROM products\nORDER BY price;", "play_ds": "shop", "quiz": [{ "q": "What size does a parcel of exactly 5.00 kg get?", "opts": ["medium", "large", "NULL"], "a": 1, "why": "5.00 < 1 is false and 5.00 < 5 is false, so neither WHEN matches and the ELSE gives 'large'." }, { "q": "How many parcels does the lesson's CASE call 'medium'?", "opts": ["2", "3", "1"], "a": 0, "why": "3.20 kg and 1.10 kg are at least 1 and under 5. 5.00 is not under 5, so it is large.", "run": "SELECT count(*) FROM parcels WHERE CASE WHEN weight_kg < 1 THEN 'small' WHEN weight_kg < 5 THEN 'medium' ELSE 'large' END = 'medium';\n", "rows": [["2"]] }] }, "cte": { "id": "cte", "title": "CTEs: name a step with WITH", "sim": "query", "keywords": ["cte", "with", "common table expression", "named subquery", "readability"], "setup": "CREATE TABLE departures (\n  dep_id    integer PRIMARY KEY,\n  stop      text NOT NULL,\n  route     text NOT NULL,\n  minute    integer NOT NULL\n);\nINSERT INTO departures VALUES\n  (1, 'Market Sq', '12', 5), (2, 'Library', '7', 9), (3, 'Market Sq', '7', 14), (4, 'Station', '12', 15),\n  (5, 'Market Sq', '30', 22), (6, 'Station', '7', 31), (7, 'Library', '12', 40);\n", "sql": "WITH per_stop AS (\n  SELECT stop, count(*) AS buses\n  FROM departures\n  GROUP BY stop\n)\nSELECT stop, buses\nFROM per_stop\nWHERE buses >= 2\nORDER BY buses DESC, stop;\n", "what": "A CTE (common table expression) is a query with a name, written in a `WITH` clause before the main query. The main query reads it as if it were a table.", "need": "Long queries are easier to read and check one step at a time: first count buses per stop, then pick the busy stops.", "analogy": 'A recipe that says "first make the sauce" and then uses "the sauce" in later steps, instead of repeating its ingredients each time.', "how": ["PostgreSQL works out the WITH query.", "Its result gets the name you gave it, here `per_stop`.", "The main query reads `per_stop` like a table.", "One WITH can hold several named queries, separated by commas, and later ones can read earlier ones."], "takeaways": ["A CTE exists only for the one statement it belongs to.", "Name each step after what it holds.", "PostgreSQL may inline a CTE into the main query; `MATERIALIZED` forces it to be worked out once.", "`WITH RECURSIVE` lets a CTE read itself, for trees and chains."], "mistake": "Expecting to use a CTE in the next statement. It disappears when the statement ends; create a view or table if you need it again.", "play": "WITH spend AS (\n  SELECT o.customer_id, sum(i.quantity * i.unit_price) AS total\n  FROM orders o JOIN order_items i ON i.order_id = o.order_id\n  GROUP BY o.customer_id\n)\nSELECT c.full_name, s.total\nFROM spend s JOIN customers c ON c.customer_id = s.customer_id\nORDER BY s.total DESC\nLIMIT 5;", "play_ds": "shop", "quiz": [{ "q": "Where can `per_stop` be used?", "opts": ["Only in the statement whose WITH defines it", "In every later query in the session", "Only inside another CTE"], "a": 0, "why": "A CTE belongs to one statement. After that statement ends, the name is gone." }, { "q": "What does the lesson's query return?", "opts": ["Market Sq 3, Library 2, Station 2", "Market Sq 3 only", "Seven rows, one per departure"], "a": 0, "why": "per_stop has one row per stop; all three have at least 2 buses, sorted by buses, then by name.", "run": "WITH per_stop AS (SELECT stop, count(*) AS buses FROM departures GROUP BY stop) SELECT stop, buses FROM per_stop WHERE buses >= 2 ORDER BY buses DESC, stop;\n", "rows": [["Market Sq", "3"], ["Library", "2"], ["Station", "2"]] }] }, "recursive-cte": { "id": "recursive-cte", "title": "Recursive CTEs: walk a tree", "sim": "query", "keywords": ["recursive", "with recursive", "tree", "hierarchy", "graph", "depth"], "setup": "CREATE TABLE folders (\n  folder_id integer PRIMARY KEY,\n  name      text NOT NULL,\n  parent_id integer REFERENCES folders\n);\nINSERT INTO folders VALUES\n  (1, 'home', NULL), (2, 'photos', 1), (3, 'music', 1), (4, 'holiday', 2),\n  (5, 'beach', 4), (6, 'jazz', 3), (7, 'scans', 2);\n", "sql": "WITH RECURSIVE tree AS (\n  SELECT folder_id, name, 0 AS depth\n  FROM folders\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT f.folder_id, f.name, t.depth + 1\n  FROM folders f\n  JOIN tree t ON f.parent_id = t.folder_id\n)\nSELECT name, depth\nFROM tree\nORDER BY depth, name;\n", "what": "`WITH RECURSIVE` lets a CTE read its own rows. It starts from a first query, then repeatedly runs a second query on the rows found last time, until a round finds nothing new.", "need": "Folders inside folders, managers of managers, replies to replies: you don't know how many levels there are, so no fixed number of joins can follow them all.", "analogy": "Ripples in a pond: the stone makes the first ring, each ring makes the next one, and it stops when a ring reaches the edge.", "how": ["The part before `UNION ALL` runs once: here, the top folder.", "Those rows are the working table.", "The part after `UNION ALL` joins the working table to find the next level; its new rows become the next working table.", "When a round returns no rows, the recursion stops, and the main query reads everything that was found."], "takeaways": ["Two parts: a starting query, then a query that reads the CTE itself.", "Carry a depth counter to know how far down each row is.", "`UNION` (instead of UNION ALL) drops rows already seen, which stops loops in graphs.", "Always make sure some round finds nothing, or the query never ends."], "mistake": "Leaving out the join condition, or following a cycle (A is B's parent and B is A's). The rounds never come up empty; add a depth limit or use UNION to stop repeats.", "play": "WITH RECURSIVE chain AS (\n  SELECT emp_id, full_name, manager_id, 0 AS level\n  FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, e.full_name, e.manager_id, c.level + 1\n  FROM employees e JOIN chain c ON e.manager_id = c.emp_id\n)\nSELECT level, count(*) FROM chain GROUP BY level ORDER BY level;", "play_ds": "staff", "quiz": [{ "q": "In this query, which rows make up the working table for round 2?", "opts": ["The rows found in round 1: photos and music", "Every row found so far", "The whole folders table"], "a": 0, "why": "Each round reads only the rows the previous round found. Round 1 found photos and music, so round 2 looks for their children: holiday, scans and jazz." }, { "q": "What depth does the folder beach get?", "opts": ["3", "2", "4"], "a": 0, "why": "home is 0, photos 1, holiday 2, and beach, inside holiday, is 3: one round per level.", "run": "WITH RECURSIVE tree AS (SELECT folder_id, name, 0 AS depth FROM folders WHERE parent_id IS NULL UNION ALL SELECT f.folder_id, f.name, t.depth + 1 FROM folders f JOIN tree t ON f.parent_id = t.folder_id) SELECT depth FROM tree WHERE name = 'beach';\n", "rows": [["3"]] }] }, "window-functions": { "id": "window-functions", "title": "Window functions: a value from related rows", "sim": "query", "keywords": ["window", "over", "partition by", "analytic", "window function"], "setup": "CREATE TABLE readings (\n  city      text NOT NULL,\n  day       integer NOT NULL,\n  temp_c    integer NOT NULL,\n  PRIMARY KEY (city, day)\n);\nINSERT INTO readings VALUES\n  ('Oslo', 1, 4), ('Oslo', 2, 7), ('Oslo', 3, 5),\n  ('Lima', 1, 19), ('Lima', 2, 22), ('Lima', 3, 21), ('Lima', 4, 18);\n", "sql": "SELECT city, day, temp_c,\n       max(temp_c) OVER (PARTITION BY city) AS city_high\nFROM readings\nORDER BY city, day;\n", "what": "A window function works out a value for each row from a set of related rows, called its window. Unlike `GROUP BY`, the rows are not squashed: every row stays, with the new value next to it.", "need": `"Show each reading next to its city's highest" needs both the single row and a total over its group in the same result.`, "analogy": "A class photo with each pupil's height written under them, plus a note of the tallest in their row. Nobody leaves the photo; each pupil just gets an extra label.", "how": ["`OVER (…)` marks a window function and says what the window is.", "`PARTITION BY city` splits the rows into one window per city.", "The function reads the rows of each row's window.", "Every row keeps its own columns and gets the result as one more column."], "takeaways": ["Window functions keep every row; GROUP BY returns one row per group.", "`PARTITION BY` is like GROUP BY for windows; without it, the window is all the rows.", "`ORDER BY` inside OVER sets the order within each window, which matters for running totals and ranks.", "Window functions run after WHERE and GROUP BY, so they can't be used in WHERE."], "mistake": "Trying `WHERE max(temp_c) OVER (PARTITION BY city) = temp_c`. Window functions aren't allowed in WHERE; put the query in a CTE and filter its result.", "play": "SELECT full_name, dept_id, salary,\n       round(avg(salary) OVER (PARTITION BY dept_id), 2) AS dept_avg\nFROM employees\nORDER BY dept_id, salary DESC;", "play_ds": "staff", "say": { "split": "**OVER (PARTITION BY city)**: the rows split into one window per city. Every row stays; each will get its city's highest temperature." }, "quiz": [{ "q": "This query returns how many rows?", "opts": ["2, one per city", "7, one per reading", "1"], "a": 1, "why": "A window function never removes rows. Each of the 7 readings comes back with its city's high next to it." }, { "q": "What is city_high on Oslo's day 1?", "opts": ["7", "4", "22"], "a": 0, "why": "The window is all of Oslo's rows, whose highest temperature is 7. Each row keeps its own temp_c beside it.", "run": "SELECT city_high FROM (\n  SELECT day, max(temp_c) OVER (PARTITION BY city) AS city_high\n  FROM readings WHERE city = 'Oslo'\n) t WHERE day = 1;\n", "rows": [["7"]] }] }, "row-number": { "id": "row-number", "title": "ROW_NUMBER: number the rows", "sim": "query", "keywords": ["row_number", "numbering", "top n per group", "dedupe", "position"], "setup": "CREATE TABLE queue (\n  ticket    integer PRIMARY KEY,\n  desk      text NOT NULL,\n  arrived   integer NOT NULL\n);\nINSERT INTO queue VALUES\n  (101, 'passports', 9), (102, 'parking', 4), (103, 'passports', 2), (104, 'parking', 11),\n  (105, 'passports', 6), (106, 'parking', 7);\n", "sql": "SELECT desk, ticket, arrived,\n       row_number() OVER (PARTITION BY desk ORDER BY arrived) AS place\nFROM queue\nORDER BY desk, place;\n", "what": "`row_number()` gives each row its position in its window: 1, 2, 3 and so on, in the order set by `ORDER BY` inside `OVER`. Every row gets a different number, even when values tie.", "need": '"Who is first in each queue?", "the latest order of each customer", "remove duplicate rows but keep one": all of these start by numbering rows within a group.', "analogy": "Handing out numbered tickets at each desk: the earliest person at the passport desk gets 1, the next gets 2, and the parking desk starts again from 1.", "how": ["`PARTITION BY desk` starts a separate count for each desk.", "`ORDER BY arrived` decides who gets 1, 2, 3 within the desk.", "Each row gets the next number in its partition.", "Wrap the query in a CTE and filter `WHERE place = 1` to keep the first per group."], "takeaways": ["Numbers restart at 1 in every partition.", "Ties get different numbers in no promised order; add a column to ORDER BY to make it predictable.", "Use rank or dense_rank when ties should share a number.", "Top-N per group: number in a CTE, then filter `WHERE n <= N`."], "mistake": "Leaving out ORDER BY inside OVER. The numbering then follows whatever order the rows arrive in, which can change from run to run.", "play": "WITH numbered AS (\n  SELECT o.*, row_number() OVER (PARTITION BY customer_id ORDER BY ordered_at DESC) AS n\n  FROM orders o\n)\nSELECT customer_id, order_id, ordered_at FROM numbered WHERE n = 1 ORDER BY customer_id;", "play_ds": "shop", "quiz": [{ "q": "Two people arrive at the parking desk at the same minute. What row_number do they get?", "opts": ["The same number", "Different numbers, in no promised order", "NULL"], "a": 1, "why": "row_number always gives distinct numbers. With a tie, which one gets the lower number is not defined, so add a tie-breaker such as ticket to the ORDER BY." }, { "q": "At the parking desk, which place does ticket 104 (arrived at 11) get?", "opts": ["3", "6", "2"], "a": 0, "why": "Numbering restarts for each desk. At parking, 102 came at 4, 106 at 7 and 104 at 11.", "run": "SELECT place FROM (SELECT ticket, row_number() OVER (PARTITION BY desk ORDER BY arrived) AS place FROM queue) AS q WHERE ticket = 104;\n", "rows": [["3"]] }] }, "rank-dense-rank": { "id": "rank-dense-rank", "title": "RANK and DENSE_RANK: places with ties", "sim": "query", "keywords": ["rank", "dense_rank", "ties", "leaderboard", "position"], "setup": "CREATE TABLE quiz_night (\n  team      text PRIMARY KEY,\n  points    integer NOT NULL\n);\nINSERT INTO quiz_night VALUES\n  ('Brainstorm', 42), ('Owls', 38), ('Quizards', 42), ('Night Shift', 35), ('Fact Finders', 38), ('Late Arrivals', 29);\n", "sql": "SELECT team, points,\n       rank()       OVER (ORDER BY points DESC) AS rank,\n       dense_rank() OVER (ORDER BY points DESC) AS dense_rank\nFROM quiz_night\nORDER BY points DESC, team;\n", "what": "`rank()` and `dense_rank()` give each row its place in the order, and rows that tie share a place. After a tie, `rank` skips numbers (1, 1, 3) and `dense_rank` doesn't (1, 1, 2).", "need": "Leaderboards have ties. Two teams on 42 points both came first; the question is whether the next team is third or second.", "analogy": "A race where two runners cross the line together: both get gold. At the Olympics the next runner gets bronze (rank); on a school sports day they might get silver (dense_rank).", "how": ["The rows are sorted by `ORDER BY` inside OVER.", "Rows with the same value are peers and get the same place.", "rank = 1 + the number of rows strictly ahead.", "dense_rank = the number of different values up to and including this one."], "takeaways": ["rank leaves gaps after ties; dense_rank doesn't.", "row_number never gives two rows the same number.", "With no ties, all three give the same numbers.", 'Use dense_rank for "the top 3 scores", rank for "the top 3 finishers".'], "mistake": "Using `rank() <= 3` to get the three highest different scores. With a tie for first, rank jumps from 1 to 3 and you may get fewer distinct scores than you wanted; dense_rank counts distinct values.", "play": "SELECT full_name, salary,\n       rank() OVER (ORDER BY salary DESC) AS r,\n       dense_rank() OVER (ORDER BY salary DESC) AS dr\nFROM employees\nORDER BY salary DESC\nLIMIT 12;", "play_ds": "staff", "quiz": [{ "q": "Scores 42, 42, 38, 38, 35. What is the rank of the 35?", "opts": ["3", "5", "4"], "a": 1, "why": "Four rows are strictly ahead of it, so rank = 1 + 4 = 5. Its dense_rank is 3, because there are three different scores up to and including 35." }, { "q": "Scores 42, 42, 38, 38, 35, 29. What dense_rank does Night Shift (35) get?", "opts": ["3", "5", "4"], "a": 0, "why": "dense_rank leaves no gaps: 42 is 1, 38 is 2, 35 is 3. rank would give 5.", "run": "SELECT dense_rank FROM (SELECT team, dense_rank() OVER (ORDER BY points DESC) AS dense_rank FROM quiz_night) AS r WHERE team = 'Night Shift';\n", "rows": [["3"]] }] }, "lead-lag": { "id": "lead-lag", "title": "LAG and LEAD: look at the row before or after", "sim": "query", "keywords": ["lag", "lead", "previous row", "next row", "change", "difference"], "setup": "CREATE TABLE meter (\n  day       integer PRIMARY KEY,\n  kwh       numeric(5,1) NOT NULL\n);\nINSERT INTO meter VALUES (1, 8.2), (2, 9.0), (3, 7.4), (4, 7.9), (5, 11.3), (6, 10.1);\n", "sql": "SELECT day, kwh,\n       lag(kwh) OVER (ORDER BY day)       AS day_before,\n       kwh - lag(kwh) OVER (ORDER BY day) AS change\nFROM meter\nORDER BY day;\n", "what": "`lag(x)` reads x from the row before the current one, in the window's order; `lead(x)` reads it from the row after. Both give NULL when there is no such row.", "need": "Change from one day to the next, time between two visits, or whether a price went up: all of these compare a row with its neighbour.", "analogy": "Reading a diary and glancing back at yesterday's page to see how much the weather changed.", "how": ['`ORDER BY day` inside OVER sets what "before" and "after" mean.', "lag looks one row back; lag(x, 2) looks two rows back.", "The first row has nothing before it, so lag gives NULL (or the default you pass as a third argument).", "Arithmetic with that NULL is NULL too, so the first change is NULL."], "takeaways": ["lag looks back, lead looks ahead.", "The ORDER BY inside OVER decides the neighbours.", "Add PARTITION BY to stop lag reaching into another group's rows.", "`lag(x, 1, 0)` gives 0 instead of NULL at the edge."], "mistake": "Forgetting PARTITION BY when the table holds several meters. Then the first reading of meter B looks back at the last reading of meter A.", "play": "SELECT emp_id, changed_on, salary,\n       salary - lag(salary) OVER (PARTITION BY emp_id ORDER BY changed_on) AS raise\nFROM salary_history\nORDER BY emp_id, changed_on\nLIMIT 15;", "play_ds": "staff", "quiz": [{ "q": "What does `lead(kwh) OVER (ORDER BY day)` give for day 6?", "opts": ["10.1", "NULL", "8.2"], "a": 1, "why": "Day 6 is the last row, so there is no row after it and lead gives NULL." }, { "q": "What is the change on day 3?", "opts": ["-1.6", "1.6", "NULL"], "a": 0, "why": "Day 3 used 7.4 kWh and the day before 9.0, so the change is 7.4 − 9.0. Only day 1 has NULL, with no day before it.", "run": "SELECT change FROM (SELECT day, kwh - lag(kwh) OVER (ORDER BY day) AS change FROM meter) AS m WHERE day = 3;\n", "rows": [["-1.6"]] }] }, "running-totals": { "id": "running-totals", "title": "Running totals: sum up to this row", "sim": "query", "keywords": ["running total", "cumulative sum", "moving average", "frame", "rows between"], "setup": "CREATE TABLE savings (\n  saver     text NOT NULL,\n  week      integer NOT NULL,\n  amount    integer NOT NULL,\n  PRIMARY KEY (saver, week)\n);\nINSERT INTO savings VALUES\n  ('Ola', 1, 20), ('Ola', 2, 15), ('Ola', 3, 30), ('Ola', 4, 10),\n  ('Teo', 1, 5), ('Teo', 2, 25), ('Teo', 3, 0);\n", "sql": "SELECT saver, week, amount,\n       sum(amount) OVER (PARTITION BY saver ORDER BY week) AS saved_so_far\nFROM savings\nORDER BY saver, week;\n", "what": "A running total adds up a column from the start of the window to the current row. `sum(…) OVER (… ORDER BY …)` does exactly that, because with ORDER BY the default window frame runs from the first row up to the current one.", "need": "A balance after each payment, sales so far this month, points after each round: anywhere the answer builds up row by row.", "analogy": "A piggy bank with a running note: after each week you write down not what you put in, but how much is in there now.", "how": ["`PARTITION BY saver` keeps each saver's total separate.", "`ORDER BY week` puts each saver's weeks in order.", "For each row, the frame is every row from the first week to this one.", "sum adds the frame, so each row shows the total so far."], "takeaways": ["With ORDER BY in OVER, sum gives a running total.", "Without ORDER BY, the frame is the whole partition and every row gets the grand total.", "`ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` makes a moving 3-row window.", "Rows that tie on ORDER BY are added together in the default frame; ROWS counts them one at a time."], "mistake": 'Leaving ORDER BY out of OVER and wondering why every row shows the same number. Without an order there is no "so far", so the whole partition is summed.', "play": "SELECT changed_on, salary,\n       round(avg(salary) OVER (ORDER BY changed_on ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS moving_avg\nFROM salary_history\nWHERE emp_id = 3\nORDER BY changed_on;", "play_ds": "staff", "say": { "split": "**OVER (PARTITION BY saver ORDER BY week)**: one window per saver, each in week order. Each row will add up its saver's weeks so far." }, "quiz": [{ "q": "What is Teo's saved_so_far in week 3, when he saves 0?", "opts": ["0", "30", "NULL"], "a": 1, "why": "The frame is weeks 1 to 3: 5 + 25 + 0 = 30. A zero week keeps the total where it was." }, { "q": "What is Ola's saved_so_far in week 3?", "opts": ["65", "30", "75"], "a": 0, "why": "The running sum adds Ola's weeks 1 to 3: 20 + 15 + 30. Week 4 is not in the frame yet.", "run": "SELECT saved FROM (SELECT saver, week, sum(amount) OVER (PARTITION BY saver ORDER BY week) AS saved FROM savings) AS s WHERE saver = 'Ola' AND week = 3;\n", "rows": [["65"]] }] }, "normalization": { "id": "normalization", "title": "Normalization: one fact in one place", "sim": "script", "links": true, "keywords": ["normalization", "normal form", "1nf", "2nf", "3nf", "anomaly", "redundancy"], "setup": "CREATE TABLE orders_flat (\n  order_id        integer PRIMARY KEY,\n  customer        text NOT NULL,\n  customer_email  text NOT NULL,\n  item            text NOT NULL\n);\nINSERT INTO orders_flat VALUES\n  (1, 'Ines', 'ines@post.test', 'kettle'), (2, 'Ravi', 'ravi@post.test', 'lamp'),\n  (3, 'Ines', 'ines@post.test', 'mug'), (4, 'Ines', 'ines@post.test', 'teapot');\n", "sql": "UPDATE orders_flat SET customer_email = 'ines@mail.test' WHERE order_id = 1;\nSELECT DISTINCT customer, customer_email FROM orders_flat ORDER BY customer;\nCREATE TABLE customers (customer_id serial PRIMARY KEY, name text UNIQUE NOT NULL, email text NOT NULL);\nINSERT INTO customers (name, email) SELECT DISTINCT ON (customer) customer, customer_email FROM orders_flat ORDER BY customer, order_id DESC;\nCREATE TABLE orders (order_id integer PRIMARY KEY, customer_id integer NOT NULL REFERENCES customers, item text NOT NULL);\nINSERT INTO orders SELECT f.order_id, c.customer_id, f.item FROM orders_flat f JOIN customers c ON c.name = f.customer;\nDROP TABLE orders_flat;\nUPDATE customers SET email = 'ines@mail.test' WHERE name = 'Ines';\n", "intro": "One table holds everything. Ines's email is typed out on three rows: the same fact, stored three times.", "what": "Normalization means arranging tables so that each fact is stored exactly once. Repeated facts move into their own table, and rows point at them with a key.", "need": "When a fact is copied onto many rows, every copy has to change together. Miss one and the database now disagrees with itself, and no query can tell which copy is right.", "analogy": "A school keeping each pupil's address on every homework sheet. When a family moves, someone has to find and fix every sheet, and one always gets missed. Better to keep addresses on one register and write only the pupil's number on the sheets.", "how": ["Look for values that repeat because they describe something else (Ines's email describes Ines, not an order).", "Move them into their own table with a key: `customers`.", "Replace the copies with a foreign key to that table.", "Now an update changes one row, and every order sees it."], "takeaways": ["One fact, one place: that is the whole idea.", "Repeated data causes update anomalies: copies that disagree.", "Normal forms (1NF, 2NF, 3NF) are checklists for finding those repeats.", "Normalized tables are joined back together when you query them."], "mistake": "Splitting everything into tiny tables 'to be safe'. Normalize facts that really repeat; a value that belongs to the row itself (the item ordered) stays put.", "play": "SELECT o.order_id, c.full_name, c.email\nFROM orders o\nJOIN customers c ON c.customer_id = o.customer_id\nWHERE c.customer_id = 3;", "play_ds": "shop", "steps": [{ "pre": "Ines changes her email. The update only names order 1, so only that copy is lit.", "say": "Order 1 now says `ines@mail.test`, but orders 3 and 4 still say `ines@post.test`. The table disagrees with itself: an **update anomaly**.", "expect": "ok" }, { "say": "Asking for Ines's email now gives two different answers. Nothing in the data says which one is true.", "expect": "ok" }, { "say": "The fix: customers get their own table, with one row per customer.", "expect": "ok" }, { "say": "Each customer is copied in once, keeping the newest email.", "expect": "ok" }, { "say": "Orders get their own table too, holding a `customer_id` instead of the customer's name and email.", "expect": "ok" }, { "say": "Each order now points at its customer. The lines show the links.", "expect": "ok" }, { "say": "The old flat table is no longer needed.", "expect": "ok" }, { "pre": "Changing Ines's email again now touches exactly one row.", "say": "One row changed, and all three of Ines's orders see the new email through the link. No copy can be left behind.", "expect": "ok" }], "quiz": [{ "q": "In `orders_flat`, why is `customer_email` a problem but `item` is not?", "opts": ["The email describes the customer and repeats on every one of their orders; the item belongs to the order itself", "Emails are longer than items", "Items never change"], "a": 0, "why": "A value that depends on something other than the row's own key (the email depends on the customer) repeats wherever that thing appears. That is what normalization moves out." }, { "q": "Ines changes her email. In `orders_flat`, how many rows must the UPDATE change?", "opts": ["1", "3", "4"], "a": 1, "why": "Her email is copied onto each of her 3 orders, so all 3 rows must change, and missing one leaves the table disagreeing with itself. With a separate customers table it would be 1 row.", "run": "SELECT count(*) FROM orders_flat WHERE customer = 'Ines';\n", "rows": [["3"]] }] }, "denormalization": { "id": "denormalization", "title": "Denormalization: copy on purpose for speed", "sim": "plans", "keywords": ["denormalization", "precomputed", "summary column", "redundancy", "read performance"], "setup": "CREATE TABLE orders (order_id integer PRIMARY KEY, placed integer NOT NULL);\nCREATE TABLE order_lines (order_id integer NOT NULL REFERENCES orders, line integer NOT NULL, amount numeric(8,2) NOT NULL, PRIMARY KEY (order_id, line));\nINSERT INTO orders SELECT g, 1 + g % 28 FROM generate_series(1, 1500) g;\nINSERT INTO order_lines SELECT o, l, ((o * 7 + l * 13) % 50) + 0.99 FROM generate_series(1, 1500) o, generate_series(1, 4) l;\nANALYZE orders; ANALYZE order_lines;\n", "sql": "SELECT o.order_id, sum(l.amount) AS total\nFROM orders o\nJOIN order_lines l ON l.order_id = o.order_id\nWHERE o.order_id BETWEEN 100 AND 104\nGROUP BY o.order_id\nORDER BY o.order_id;\n", "what": "Denormalization is copying or precomputing data on purpose, so that a frequent read doesn't have to join or add things up every time. You trade extra work on every write for less work on every read.", "need": "A shop's order page shows each order's total thousands of times a day, but an order changes rarely. Adding the lines up on every page view repeats the same sum over and over.", "analogy": "Writing the total at the bottom of a shopping receipt. You could add up the lines every time you look, but writing it once saves effort, as long as you rewrite it when a line changes.", "how": ["Start from a normalized design.", "Measure a read that is slow or very frequent.", "Store the result it needs (here `orders.total`) next to the data it describes.", "Keep the copy correct on every write: in the same transaction, with a trigger, or with a materialized view you refresh."], "takeaways": ["Denormalize only after measuring a real need.", "Every copy must be kept in step with the original, on every write.", "Good candidates: totals, counts, and values read far more often than they change.", "A materialized view is a tidy, explicit kind of denormalization."], "mistake": "Adding a total column and forgetting the code path that edits order lines. The stored total goes stale, and nothing warns you.", "play": "SELECT o.order_id, sum(i.quantity * i.unit_price) AS total\nFROM orders o JOIN order_items i ON i.order_id = o.order_id\nGROUP BY o.order_id\nORDER BY total DESC\nLIMIT 5;", "play_ds": "shop", "variants": [{ "label": "join and add up", "say": "Normalized: PostgreSQL joins orders to their lines and adds the amounts for each order, every time the page loads." }, { "label": "stored total", "pre": "ALTER TABLE orders ADD COLUMN total numeric(10,2);\nUPDATE orders o SET total = (SELECT sum(amount) FROM order_lines l WHERE l.order_id = o.order_id);\nVACUUM ANALYZE orders;\n", "pre_say": "We add a `total` column to orders and fill it once from the order lines. From now on the total is stored, not worked out.", "sql": "SELECT order_id, total FROM orders WHERE order_id BETWEEN 100 AND 104 ORDER BY order_id", "say": "Denormalized: the total was worked out once and stored on the order. The read is a plain lookup, with no join and no sum. Same answers, less work." }], "say": { "done": "Same five totals both ways. The stored total reads fewer pages and skips the join, but now every change to an order line must also update `orders.total`." }, "quiz": [{ "q": "After adding `orders.total`, what must happen when a line's amount changes?", "opts": ["Update orders.total in the same transaction (or with a trigger)", "Nothing: PostgreSQL keeps it in step automatically", "Run ANALYZE"], "a": 0, "why": "A plain column is just a copy. PostgreSQL doesn't know it depends on order_lines, so your write path must keep it right." }, { "q": "When is a stored copy like `orders.total` worth it?", "opts": ["When reads of the total far outnumber changes to the lines", "When the lines change many times a second", "Whenever a query feels slow, before measuring"], "a": 0, "why": "Every change to a line now costs an extra write to keep the copy right. That pays off only when the value is read much more often than it changes, and you have measured that the join or SUM is the slow part." }] }, "functional-dependencies": { "id": "functional-dependencies", "title": "Functional dependencies: what decides what", "sim": "query", "keywords": ["functional dependency", "determines", "candidate key", "normal form", "data quality"], "setup": "CREATE TABLE addresses (\n  address_id  integer PRIMARY KEY,\n  street      text NOT NULL,\n  postcode    text NOT NULL,\n  town        text NOT NULL\n);\nINSERT INTO addresses VALUES\n  (1, '4 Mill Lane', 'KT3 1AA', 'Fernby'), (2, '19 Quay St', 'PL7 2BD', 'Saltmouth'),\n  (3, '2 Orchard Row', 'KT3 1AA', 'Fernby'), (4, '88 High St', 'PL7 2BD', 'Saltmouth'),\n  (5, '7 Bell Yard', 'KT3 1AA', 'Fernbey'), (6, '31 Dock Rd', 'RG9 4XZ', 'Wexcombe');\n", "sql": "SELECT postcode,\n       count(DISTINCT town) AS towns,\n       string_agg(DISTINCT town, ', ') AS spellings\nFROM addresses\nGROUP BY postcode\nHAVING count(DISTINCT town) > 1;\n", "what": "A functional dependency `A → B` means: whenever two rows have the same A, they must have the same B. Here postcode → town: one postcode belongs to one town.", "need": "Dependencies tell you where facts repeat (town repeats for every address in a postcode), which is what normalization fixes, and they let you check data for mistakes.", "analogy": "A phone number decides whose phone it is. If one number shows up with two different owners, something was written down wrong.", "how": ["Pick the rule: postcode → town.", "Group rows by the deciding column (postcode).", "Count the distinct values of the decided column (town) in each group.", "Any group with more than one breaks the rule, and shows exactly which rows disagree."], "takeaways": ["A → B: same A, same B.", "A key decides every other column of its table.", "A dependency on something that isn't the key (postcode → town) is a sign the decided column belongs in another table.", "`GROUP BY A HAVING count(DISTINCT B) > 1` finds rows that break A → B."], "mistake": "Assuming a dependency from a small sample. Two rows that agree don't prove a rule; check the whole table, and ask whether the real world guarantees it.", "play": "SELECT product_id, count(DISTINCT unit_price) AS prices\nFROM order_items\nGROUP BY product_id\nHAVING count(DISTINCT unit_price) > 1;", "play_ds": "shop", "quiz": [{ "q": "If postcode → town holds, where does `town` belong in a normalized design?", "opts": ["In a postcodes table keyed by postcode", "On every address row, as now", "In its own table with no key"], "a": 0, "why": "Town depends on the postcode, not on the address. Storing it once per postcode means a spelling can't drift, as 'Fernbey' did here." }, { "q": "Does postcode → town actually hold in `addresses`?", "opts": ["Yes, every postcode has exactly one town", "No: KT3 1AA has two different towns", "Only for PL7 2BD"], "a": 1, "why": "Grouping by postcode and counting distinct towns gives 2 for KT3 1AA: 'Fernby' and the typo 'Fernbey'. Storing the town on every row is what let the two copies drift apart.", "run": "SELECT postcode, count(DISTINCT town) FROM addresses GROUP BY postcode ORDER BY postcode;\n", "rows": [["KT3 1AA", "2"], ["PL7 2BD", "1"], ["RG9 4XZ", "1"]] }] }, "pages-and-storage": { "id": "pages-and-storage", "title": "Pages: how a table sits on disk", "sim": "scan", "zoom": true, "keywords": ["page", "block", "heap", "8kb", "ctid", "line pointer", "storage"], "setup": "CREATE TABLE readings (\n  reading_id  integer PRIMARY KEY,\n  sensor      text NOT NULL,\n  value       numeric(6,2) NOT NULL\n);\nINSERT INTO readings SELECT g, 'sensor-' || (1 + g % 12), round((g * 37 % 1000) / 10.0, 2) FROM generate_series(1, 1800) g;\nANALYZE readings;\n", "sql": "SELECT *\nFROM readings\nWHERE sensor = 'sensor-7';\n", "what": "PostgreSQL stores a table as a list of fixed-size pages (8 kB each). Every row lives on one page, at one slot, and its address is its ctid: (page, slot). The database always reads and writes whole pages.", "need": "Disks and memory move data in blocks, not single values. Knowing that a query costs pages, not rows, explains why indexes help, why wide rows are slower, and what EXPLAIN's numbers mean.", "analogy": "A filing cabinet of identical folders. Each folder (page) holds as many forms (rows) as fit. To check one form you take out its whole folder.", "how": ["A page starts with a small header.", "After it come line pointers, one per row, growing forwards.", "Rows are stored from the end of the page backwards.", "The gap in the middle is free space; when it runs out, the next row goes on a new page."], "takeaways": ["A table is pages of 8 kB; a row is addressed by (page, slot).", "Queries are charged in pages read, not rows.", "Narrow rows fit more per page, so scans read fewer pages.", "Without an index, finding rows means reading every page."], "mistake": "Thinking that `SELECT one_column` reads less data than `SELECT *` from the table. The whole row sits on the page either way; only covering indexes avoid reading the table's pages.", "play": "SELECT ctid, order_id, status\nFROM orders\nLIMIT 12;", "play_ds": "shop", "say": { "seq": "There is no index on `sensor`, so PostgreSQL reads the table **page by page**, testing every row it finds. Green dots are rows that match." }, "quiz": [{ "q": "The row with ctid (3,17) is where?", "opts": ["Page 3, slot 17", "Row number 317", "Page 17, slot 3"], "a": 0, "why": "A ctid is (page, line pointer). It is the physical address PostgreSQL uses to find a row, and an index stores exactly this to point at rows." }, { "q": "How many 8 KB pages do the 1,800 rows of `readings` take?", "opts": ["1", "12", "1,800"], "a": 1, "why": "About 150 of these short rows fit on one 8 KB page, so 1,800 rows fill 12 pages. ANALYZE records that count in pg_class.relpages, and the planner prices a full scan by it.", "run": "SELECT relpages FROM pg_class WHERE relname = 'readings';\n", "rows": [["12"]] }] }, "btree-indexes": { "id": "btree-indexes", "title": "B-tree indexes: find a row in a few page reads", "sim": "btree", "keywords": ["b-tree", "btree", "index", "lookup", "root", "leaf", "balanced tree"], "setup": "CREATE TABLE tickets (\n  ticket_no   integer PRIMARY KEY,\n  holder      text NOT NULL,\n  seat        text NOT NULL\n);\nINSERT INTO tickets SELECT g, 'holder ' || g, chr(65 + g % 20) || (1 + g % 40) FROM generate_series(1, 2400) g;\nANALYZE tickets;\n", "sql": "SELECT *\nFROM tickets\nWHERE ticket_no = 1717;\n", "what": "A B-tree index keeps a column's values sorted in a tree of pages. From the root, each page says which child holds which range of keys, so PostgreSQL walks down a few pages to the leaf that holds the key, and the leaf entry gives the row's address.", "need": "Without an index, finding ticket 1717 means reading every page of the table. A B-tree finds it in a handful of page reads, and that number barely grows as the table grows.", "analogy": "A dictionary's guide words: open in the middle, see the page runs 'mango to mint', jump left or right, and within three or four jumps you are on the right page.", "how": ["The root page holds keys that split the leaves into ranges.", "PostgreSQL picks the child whose range contains the key and reads it.", "At the leaf, the entry for the key holds the row's ctid (page, slot).", "PostgreSQL reads that one table page and takes the row."], "takeaways": ["Every primary key and UNIQUE constraint gets a B-tree automatically.", "Lookups cost about (tree depth + 1) pages; depth grows very slowly.", "Leaves are linked in order, so ranges and ORDER BY can walk them sideways.", "Every index makes writes a little slower, because it must be updated too."], "mistake": "Indexing every column 'just in case'. Each index costs space and slows every INSERT and UPDATE. Index the columns your real queries filter, join and sort on.", "play": "SELECT order_id, status FROM orders WHERE order_id = 42;", "play_ds": "shop", "quiz": [{ "q": "The table grows from 2,400 rows to 2.4 million. Roughly how does a B-tree lookup change?", "opts": ["It reads one or two more pages", "It takes 1,000 times longer", "It stops working"], "a": 0, "why": "Each B-tree page holds hundreds of keys, so every extra level multiplies capacity by hundreds. A thousand times more rows adds about one level." }, { "q": "`tickets` has only its primary-key index. What plan does `WHERE holder = 'holder 1500'` get?", "opts": ["Index Scan using tickets_pkey", "Seq Scan on tickets", "Bitmap Index Scan on tickets_pkey"], "a": 1, "why": "The B-tree is sorted by ticket_no, so it can't find a holder. With no index on holder, PostgreSQL reads every page and filters.", "run": "EXPLAIN (COSTS OFF) SELECT seat FROM tickets WHERE holder = 'holder 1500';\n", "rows": [["Seq Scan on tickets"], ["  Filter: (holder = 'holder 1500'::text)"]] }] }, "hash-indexes": { "id": "hash-indexes", "title": "Hash indexes: equality only", "sim": "plans", "keywords": ["hash index", "using hash", "equality", "index type"], "setup": "CREATE TABLE sessions (\n  session_id  integer PRIMARY KEY,\n  token       text NOT NULL,\n  user_name   text NOT NULL\n);\nINSERT INTO sessions SELECT g, md5('session' || g), 'user' || (g % 300) FROM generate_series(1, 3000) g;\nANALYZE sessions;\n", "sql": "SELECT session_id, user_name\nFROM sessions\nWHERE token = md5('session1234');\n", "what": 'A hash index stores a hash of each value, grouped into buckets. It can answer only one question, "which rows equal this value?", and it answers it quickly.', "need": "Long values such as tokens are looked up only by exact match. A hash index stays small however long the value is, because it stores the hash, not the value.", "analogy": "A cloakroom: your coat goes on the hook matching your ticket number. Finding your coat is instant, but asking for 'all coats on hooks 40 to 60' means nothing: the hooks aren't in any useful order.", "how": ["PostgreSQL hashes the value to a 32-bit number.", "The number picks a bucket page in the index.", "The bucket holds the hashes and row addresses of matching values.", "Ranges, sorting and LIKE can't use it, because hashing throws the order away."], "takeaways": ["`CREATE INDEX … USING hash (col)` makes one.", "Only `=` can use it.", "B-tree handles `=` too, plus ranges and ORDER BY, so it is the usual choice.", "Hash indexes help most on long values searched only by equality."], "mistake": "Making a hash index for a column you also sort or range over. The planner can't use it for those queries at all.", "play": "CREATE INDEX customers_email_hash ON customers USING hash (email);\nEXPLAIN SELECT * FROM customers WHERE email = 'ada.okafor@example.test';", "play_ds": "shop", "variants": [{ "label": "no index", "say": "No index on `token`: a full scan reads every page and compares every token." }, { "label": "hash index", "pre": "CREATE INDEX sessions_token_hash ON sessions USING hash (token); ANALYZE sessions;", "pre_say": "We build a **hash index** on `token`: each token is turned into a number that says which bucket holds it.", "say": "With a hash index, PostgreSQL hashes the token, reads one bucket, and goes straight to the row." }, { "label": "range, hash index", "sql": "SELECT count(*) FROM sessions WHERE token < '1'", "differs": true, "say": "A range test on the same column: the hash index can't help, because hashes keep no order. Back to a full scan." }], "say": { "done": "Equality with a hash index reads a handful of pages instead of the whole table, but the moment the question is a range, the hash index is useless." }, "quiz": [{ "q": "Which query can use a hash index on `token`?", "opts": ["WHERE token = 'abc'", "WHERE token > 'abc'", "ORDER BY token"], "a": 0, "why": "Hashing scrambles the order of values, so only exact equality can be answered from it." }, { "q": "With a hash index on `token`, what plan does `WHERE token > 'f'` get?", "opts": ["Index Scan using the hash index", "Seq Scan on sessions", "Bitmap Heap Scan on sessions"], "a": 1, "why": "A hash scatters values with no order, so it can't answer 'greater than'. PostgreSQL falls back to reading the whole table.", "run": "CREATE INDEX sessions_token_h ON sessions USING hash (token);\nEXPLAIN (COSTS OFF) SELECT user_name FROM sessions WHERE token > 'f';\n", "rows": [["Seq Scan on sessions"], ["  Filter: (token > 'f'::text)"]] }] }, "composite-indexes": { "id": "composite-indexes", "title": "Composite indexes: column order matters", "sim": "plans", "keywords": ["composite index", "multi-column index", "leftmost prefix", "column order"], "setup": "CREATE TABLE bookings (\n  booking_id  integer PRIMARY KEY,\n  room        text NOT NULL,\n  day         integer NOT NULL,\n  guest       text NOT NULL\n);\nINSERT INTO bookings SELECT g, 'room-' || (1 + g % 40), 1 + (g / 40) % 90, 'guest ' || g FROM generate_series(1, 3600) g;\nCREATE INDEX bookings_room_day ON bookings (room, day);\nANALYZE bookings;\n", "sql": "SELECT booking_id, guest\nFROM bookings\nWHERE room = 'room-7' AND day = 31;\n", "what": "A composite index sorts by several columns: first by the first column, then by the second within each value of the first. It helps queries that filter on its leading columns.", "need": '"Who booked room 7 on day 31?" filters two columns. One index on (room, day) answers it in a few page reads.', "analogy": "A phone book sorted by surname, then first name. Finding 'Okafor, Ada' is quick. Finding everyone called 'Ada' isn't: the Adas are scattered across every surname.", "how": ["Entries are sorted by room, then by day within each room.", "`room = … AND day = …` jumps straight to one spot.", "`room = …` alone still works: it reads one contiguous run.", "`day = …` alone can't jump anywhere, because days are scattered across every room."], "takeaways": ["Put the column you always filter on first.", "Equality columns first, then a range column.", "(a, b) also serves queries on a alone, but not on b alone.", "Two separate indexes are usually weaker than one composite index for combined filters."], "mistake": "Creating (day, room) when most queries filter by room only. The index then helps almost none of them.", "play": "CREATE INDEX ON orders (customer_id, ordered_at);\nEXPLAIN SELECT * FROM orders WHERE customer_id = 7 ORDER BY ordered_at;", "play_ds": "shop", "variants": [{ "label": "room and day", "say": "Both columns of the index are given, so PostgreSQL goes straight to (room-7, day 31)." }, { "label": "room only", "sql": "SELECT booking_id, guest FROM bookings WHERE room = 'room-7'", "differs": true, "say": "Only the first column: still a precise jump, then a short run through room-7's entries." }, { "label": "day only", "sql": "SELECT booking_id, guest FROM bookings WHERE day = 31", "differs": true, "say": "Only the second column: day 31 appears inside every room's section, so the index can't jump to it. PostgreSQL scans the table instead." }], "say": { "done": "The same index helps a lot when the query starts from its first column, and not at all when it starts from the second." }, "quiz": [{ "q": "With an index on (room, day), which filter can it serve best?", "opts": ["room = 'room-7' AND day > 20", "day > 20", "guest = 'guest 5'"], "a": 0, "why": "The index jumps to room-7 and then reads its day range in order. Without room it has no place to start." }, { "q": "The index is on (room, day). What plan does `WHERE day = 12` alone get?", "opts": ["Index Scan using bookings_room_day", "Seq Scan on bookings", "Bitmap Index Scan on bookings_room_day"], "a": 1, "why": "Entries are sorted by room first, so the day-12 rows are scattered through every room's section. Without the leading column the index doesn't help, and PostgreSQL scans the table.", "run": "EXPLAIN (COSTS OFF) SELECT guest FROM bookings WHERE day = 12;\n", "rows": [["Seq Scan on bookings"], ["  Filter: (day = 12)"]] }] }, "covering-indexes": { "id": "covering-indexes", "title": "Covering indexes: answer from the index alone", "sim": "plans", "keywords": ["covering index", "include", "index only scan", "visibility map"], "setup": "CREATE TABLE products (\n  product_id  integer PRIMARY KEY,\n  sku         text NOT NULL,\n  name        text NOT NULL,\n  notes       text NOT NULL\n);\nINSERT INTO products SELECT g, 'SKU-' || lpad(((g * 7919) % 3000 + 1)::text, 5, '0'), 'product ' || g, repeat('detail ', 12) FROM generate_series(1, 3000) g;\n", "sql": "SELECT sku, name\nFROM products\nWHERE sku BETWEEN 'SKU-01000' AND 'SKU-01060';\n", "what": "A covering index holds every column a query needs, so PostgreSQL can answer from the index without visiting the table. `INCLUDE` adds columns to the index's leaves without sorting by them.", "need": "An index scan normally reads the index and then a table page for every match. If the index already holds the answer, all those table visits disappear.", "analogy": "A library catalogue card that lists the book's title and shelf. If all you needed was the title, you never walk to the shelf.", "how": ["`CREATE INDEX … (sku) INCLUDE (name)` stores name next to each sku in the leaves.", "The plan becomes an **Index Only Scan**.", "PostgreSQL still checks a small visibility map to know that the rows are visible to everyone.", "VACUUM keeps that map up to date; on a busy table, some table pages may still be read."], "takeaways": ["Covering = every column the query touches is in the index.", "INCLUDE columns ride along without affecting the sort order.", "Index Only Scan skips the table pages.", "Keep covering indexes for hot queries: every included column makes the index bigger."], "mistake": "Adding `SELECT *` to a query you made covering. One extra column that isn't in the index sends PostgreSQL back to the table for every row.", "play": "CREATE INDEX ON products (category_id) INCLUDE (name, price);\nVACUUM ANALYZE products;\nEXPLAIN (ANALYZE, BUFFERS) SELECT name, price FROM products WHERE category_id = 3;", "play_ds": "shop", "variants": [{ "label": "index on sku", "pre": "CREATE INDEX products_sku ON products (sku); VACUUM ANALYZE products;", "pre_say": "We build a plain B-tree index on `sku`. VACUUM then marks the table pages as visible to everyone.", "say": "An index on `sku` finds the 61 rows quickly, but `name` lives only in the table. The rows were added in a shuffled order, so they sit on many different table pages, and PostgreSQL must read each one." }, { "label": "sku INCLUDE name", "pre": "DROP INDEX products_sku; CREATE INDEX products_sku_cov ON products (sku) INCLUDE (name); VACUUM ANALYZE products;", "pre_say": "We swap it for an index on `sku` that also carries `name` in its leaves (`INCLUDE (name)`).", "say": "Now the index leaves hold `name` too. PostgreSQL answers with an **Index Only Scan** and never touches the table's pages." }], "say": { "done": "Same 61 rows. The covering index skips the table entirely, so it reads only index pages." }, "quiz": [{ "q": "The covering index is on (sku) INCLUDE (name). Which query can still be an Index Only Scan?", "opts": ["SELECT name FROM products WHERE sku = 'SKU-00042'", "SELECT notes FROM products WHERE sku = 'SKU-00042'", "SELECT * FROM products WHERE sku = 'SKU-00042'"], "a": 0, "why": "Only sku and name are in the index. Asking for notes (or *) needs the table row." }, { "q": "The index is (sku) INCLUDE (name). Now the query asks for `name, notes`. Which plan?", "opts": ["Index Only Scan using products_sku_cov", "Index Scan using products_sku_cov", "Seq Scan on products"], "a": 1, "why": "`notes` isn't in the index, so after finding the entry PostgreSQL must visit the table page too. It's still an index lookup, just no longer index-only.", "run": "CREATE INDEX products_sku_cov ON products (sku) INCLUDE (name);\nVACUUM ANALYZE products;\nEXPLAIN (COSTS OFF) SELECT name, notes FROM products WHERE sku = 'SKU-00042';\n", "rows": [["Index Scan using products_sku_cov on products"], ["  Index Cond: (sku = 'SKU-00042'::text)"]] }] }, "index-selectivity": { "id": "index-selectivity", "title": "Selectivity: when an index is worth it", "sim": "plans", "keywords": ["selectivity", "cardinality", "planner", "statistics", "skew", "most common values"], "setup": "CREATE TABLE tasks (\n  task_id   integer PRIMARY KEY,\n  status    text NOT NULL,\n  title     text NOT NULL\n);\nINSERT INTO tasks SELECT g, CASE WHEN g % 100 = 0 THEN 'blocked' WHEN g % 10 = 0 THEN 'open' ELSE 'done' END, 'task ' || g FROM generate_series(1, 4000) g;\nCREATE INDEX tasks_status ON tasks (status);\nANALYZE tasks;\n", "sql": "SELECT task_id, title\nFROM tasks\nWHERE status = 'blocked';\n", "what": "Selectivity is the share of rows a condition keeps. A very selective condition (1% of rows) makes an index worthwhile; an unselective one (90%) is cheaper as a plain scan, even when an index exists.", "need": "The same index and the same query shape can deserve opposite plans depending on the value. PostgreSQL decides per query using its statistics about how common each value is.", "analogy": "Finding the three people with green hair in a stadium: check the ticket list. Finding everyone without green hair: just let the whole stadium through the gate.", "how": ["ANALYZE records how common each value is.", "For a value, the planner estimates how many rows match.", "Few rows: read the index, then just those table pages.", "Many rows: the index would visit nearly every page anyway, in a jumpier order, so a full scan is cheaper."], "takeaways": ["An index is not always faster.", "The planner's choice depends on the value, through its statistics.", "Out-of-date statistics lead to bad choices: run ANALYZE after big changes.", "Columns with few distinct values (true/false) rarely benefit from a plain index."], "mistake": "Forcing an index (or blaming the planner) because 'an index should always be used'. On unselective filters the full scan really is cheaper.", "play": "EXPLAIN SELECT * FROM orders WHERE status = 'delivered';\nEXPLAIN SELECT * FROM orders WHERE status = 'returned';", "play_ds": "shop", "variants": [{ "label": "blocked (1%)", "say": "`blocked` is 1% of tasks. PostgreSQL uses the index and reads only the pages that hold those 40 rows." }, { "label": "open (9%)", "sql": "SELECT task_id, title FROM tasks WHERE status = 'open'", "differs": true, "say": "`open` is 9%. Matching rows are on most pages, so the index saves less." }, { "label": "done (90%)", "sql": "SELECT task_id, title FROM tasks WHERE status = 'done'", "differs": true, "say": "`done` is 90% of the table. The index would only add work, so PostgreSQL reads the table straight through." }], "say": { "done": "Same query shape, same index, three plans. The planner chose by how many rows it expected each value to match." }, "quiz": [{ "q": "Why doesn't PostgreSQL use the index for status = 'done'?", "opts": ["90% of rows match, so it would read almost every page anyway, plus the index", "The index is broken", "Indexes only work on numbers"], "a": 0, "why": "Reading the index and then nearly every table page costs more than reading the table once, in order." }, { "q": "Which filter does PostgreSQL answer with the `tasks_status` index?", "opts": ["status = 'blocked' (40 of 4,000 rows)", "status = 'done' (3,600 of 4,000 rows)", "Both, the same way"], "a": 0, "why": "40 rows is 1% of the table, so jumping through the index is cheaper than reading every page. For 'done' (90%) the full scan wins.", "run": "EXPLAIN (COSTS OFF) SELECT title FROM tasks WHERE status = 'blocked';\n", "rows": [["Bitmap Heap Scan on tasks"], ["  Recheck Cond: (status = 'blocked'::text)"], ["  ->  Bitmap Index Scan on tasks_status"], ["        Index Cond: (status = 'blocked'::text)"]] }] }, "full-table-scan": { "id": "full-table-scan", "title": "Full table scan: read every page", "sim": "scan", "keywords": ["seq scan", "sequential scan", "full scan", "table scan"], "setup": "CREATE TABLE visits (\n  visit_id    integer PRIMARY KEY,\n  page        text NOT NULL,\n  seconds     integer NOT NULL\n);\nINSERT INTO visits SELECT g, '/page/' || (g % 60), (g * 31) % 300 FROM generate_series(1, 2600) g;\nANALYZE visits;\n", "sql": "SELECT visit_id, page\nFROM visits\nWHERE seconds > 290;\n", "what": "A full table scan (`Seq Scan`) reads every page of a table from start to end and tests every row. It is the only way to answer a query when no index fits.", "need": "It is simple and, for big shares of a table, the fastest option, because it reads pages in order. It becomes slow when you need a few rows from a large table.", "analogy": "Reading a book from cover to cover to find every mention of a name, because the book has no index at the back.", "how": ["PostgreSQL starts at page 0.", "It reads each page and tests every row on it against WHERE.", "Matching rows are passed on; the rest are dropped.", "It always reads all pages, however few rows match."], "takeaways": ["Cost grows with the table's size, not with the number of matches.", "It is the right plan when many rows match, or the table is small.", "It is the wrong plan for finding a few rows in a big table: add an index.", "EXPLAIN shows it as `Seq Scan`, with `Rows Removed by Filter`."], "mistake": "Assuming a Seq Scan in EXPLAIN is always bad. On a small table, or when most rows match, it is the cheapest plan.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM movements WHERE change < -40;", "play_ds": "warehouse", "quiz": [{ "q": "A table has 500 pages and only 3 rows match. How many pages does a Seq Scan read?", "opts": ["500", "3", "1"], "a": 0, "why": "A Seq Scan can't know where the 3 rows are, so it reads every page. That is exactly the case where an index pays off." }, { "q": "`visits` has an index only on visit_id. What does `WHERE seconds = 7` get?", "opts": ["Index Scan using visits_pkey", "Seq Scan on visits", "No plan: it needs an index"], "a": 1, "why": "No index knows where seconds = 7 lives, so PostgreSQL reads every page and keeps the rows that pass the filter. A Seq Scan always works; an index is a shortcut.", "run": "EXPLAIN (COSTS OFF) SELECT visit_id FROM visits WHERE seconds = 7;\n", "rows": [["Seq Scan on visits"], ["  Filter: (seconds = 7)"]] }] }, "index-scan": { "id": "index-scan", "title": "Index scan: jump to the right pages", "sim": "scan", "keywords": ["index scan", "bitmap scan", "index only scan", "random access"], "setup": "CREATE TABLE visits (\n  visit_id    integer PRIMARY KEY,\n  page        text NOT NULL,\n  seconds     integer NOT NULL\n);\nINSERT INTO visits SELECT g, '/page/' || (g % 60), (g * 31) % 300 FROM generate_series(1, 2600) g;\nANALYZE visits;\n", "sql": "SELECT *\nFROM visits\nWHERE visit_id BETWEEN 1200 AND 1240;\n", "what": "An index scan uses an index to find matching rows, then reads only the table pages that hold them. PostgreSQL has three kinds: Index Scan, Bitmap Heap Scan (collects addresses first, then reads pages in order) and Index Only Scan (never visits the table).", "need": "Finding 41 visits out of 2,600 shouldn't mean reading the whole table. The index turns the search into a few page reads.", "analogy": "Using the index at the back of a book: look up the word, note the page numbers, and turn straight to those pages.", "how": ["PostgreSQL walks the B-tree to the first matching key.", "It follows the leaf entries in order, collecting row addresses.", "It reads just the table pages those addresses point at.", "A Bitmap Heap Scan sorts the addresses by page first, so each page is read once."], "takeaways": ["Cost grows with the number of matches, not the table's size.", "Great for few rows; worse than a full scan when matches are spread over most pages.", "Index Scan, Bitmap Heap Scan and Index Only Scan are all index scans.", "EXPLAIN shows which index, and how many pages each step read."], "mistake": "Expecting an index on a column you wrap in a function (`WHERE lower(email) = …`) to be used. The index holds `email`, not `lower(email)`; index the expression instead.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM orders WHERE order_id BETWEEN 10 AND 15;", "play_ds": "shop", "quiz": [{ "q": "Why does a Bitmap Heap Scan sort the row addresses before reading the table?", "opts": ["So each table page is read once, in order", "Because the result must be sorted", "To remove duplicate rows"], "a": 0, "why": "Several matches can sit on the same page. Sorting by page lets PostgreSQL read each page once, front to back." }, { "q": "Which filter can use the index on visit_id?", "opts": ["visit_id BETWEEN 100 AND 120", "visit_id + 0 = 100", "Neither"], "a": 0, "why": "A range on the indexed column is a short walk along the sorted B-tree. `visit_id + 0` is a computed value the index doesn't store, so that query falls back to a Seq Scan.", "run": "EXPLAIN (COSTS OFF) SELECT page FROM visits WHERE visit_id BETWEEN 100 AND 120;\n", "rows": [["Index Scan using visits_pkey on visits"], ["  Index Cond: ((visit_id >= 100) AND (visit_id <= 120))"]] }] }, "execution-plans": { "id": "execution-plans", "title": "Execution plans: the steps PostgreSQL takes", "sim": "plans", "walk": true, "keywords": ["explain", "plan", "query plan", "node", "plan tree"], "setup": "CREATE TABLE teams (team_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE scores (score_id integer PRIMARY KEY, team_id integer NOT NULL REFERENCES teams, points integer NOT NULL);\nINSERT INTO teams SELECT g, 'team ' || g FROM generate_series(1, 40) g;\nINSERT INTO scores SELECT g, 1 + g % 40, (g * 17) % 100 FROM generate_series(1, 2000) g;\nANALYZE teams; ANALYZE scores;\n", "sql": "SELECT t.name, sum(s.points) AS total\nFROM teams t\nJOIN scores s ON s.team_id = t.team_id\nGROUP BY t.name\nORDER BY total DESC\nLIMIT 3;\n", "what": "An execution plan is the tree of steps PostgreSQL chose to run a query. Each node does one job (scan a table, join, group, sort, limit) and passes its rows up to its parent. `EXPLAIN` shows the plan; `EXPLAIN ANALYZE` also runs it and shows what really happened.", "need": "SQL says what you want, not how to get it. When a query is slow, the plan shows where the time and pages go.", "analogy": "A kitchen's order ticket broken into stations: one cook fetches ingredients, one chops, one fries, one plates. Each passes its work up the line.", "how": ["The leaves of the tree read tables.", "Their rows flow upward into joins, then grouping, then sorting.", "The top node hands the final rows to you.", "Each node shows the planner's estimated rows next to the actual rows."], "takeaways": ["Read a plan from the bottom (leaves) up.", "Each node reports rows, loops, pages and time.", "A big gap between estimated and actual rows often explains a bad plan.", "`EXPLAIN` alone doesn't run the query; `EXPLAIN ANALYZE` does."], "mistake": "Running `EXPLAIN ANALYZE` on an UPDATE or DELETE outside a transaction. ANALYZE really executes it. Wrap it in BEGIN … ROLLBACK.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT c.city, count(*) FROM customers c JOIN orders o ON o.customer_id = c.customer_id\nGROUP BY c.city ORDER BY count(*) DESC;", "play_ds": "shop", "variants": [{ "label": "as written", "walk": "The plan runs **bottom up**. This leaf reads the `scores` table: it has no idea what the query will do with the rows, it just hands them up." }], "quiz": [{ "q": "In a plan, which node runs first?", "opts": ["The deepest leaves, which read tables", "The top node", "The Sort node"], "a": 0, "why": "Rows start at the leaves (scans) and flow up. The top node produces the final result last." }, { "q": "For `SELECT t.name, sum(s.points) … GROUP BY t.name`, which node is at the top of the plan (finishes last)?", "opts": ["Seq Scan on scores s", "Hash Join", "Finalize HashAggregate"], "a": 2, "why": "Plans run bottom-up: scans feed the join, and the aggregate on top only finishes once every row has arrived. The top node is the one that hands you the result.", "run": "EXPLAIN (COSTS OFF) SELECT t.name, sum(s.points) FROM teams t JOIN scores s USING (team_id) GROUP BY t.name;\n", "rows": [["Finalize HashAggregate"], ["  Group Key: t.name"], ["  ->  Hash Join"], ["        Hash Cond: (t.team_id = s.team_id)"], ["        ->  Seq Scan on teams t"], ["        ->  Hash"], ["              ->  Partial HashAggregate"], ["                    Group Key: s.team_id"], ["                    ->  Seq Scan on scores s"]] }] }, "query-optimizer": { "id": "query-optimizer", "title": "The query optimizer: estimates and statistics", "sim": "plans", "keywords": ["optimizer", "planner", "cost", "statistics", "analyze", "estimates"], "setup": "CREATE TABLE events (\n  event_id  integer PRIMARY KEY,\n  kind      text NOT NULL,\n  happened  integer NOT NULL\n);\nCREATE INDEX events_kind ON events (kind);\nINSERT INTO events SELECT g, CASE WHEN g % 500 = 0 THEN 'error' ELSE 'click' END, g FROM generate_series(1, 5000) g;\n", "sql": "SELECT event_id, happened\nFROM events\nWHERE kind = 'error';\n", "what": "The optimizer (planner) considers many ways to run a query, estimates the cost of each from statistics about the data, and picks the cheapest. Its choice is only as good as its estimates.", "need": "Join order, index or scan, hash or nested loop: the number of possible plans explodes. The optimizer chooses for you, and knowing what it relies on lets you help it.", "analogy": "A sat-nav choosing a route from what it knows about the traffic. With last year's traffic data it can confidently send you into a jam.", "how": ["ANALYZE samples each table and stores statistics: row counts, common values, how values are spread.", "For each candidate plan, the planner estimates the rows at every step and turns them into a cost.", "It picks the plan with the lowest estimated cost.", "When statistics are missing or stale, estimates go wrong, and so can the plan."], "takeaways": ["Plans are chosen by estimated cost, not measured speed.", "Statistics come from ANALYZE (autovacuum usually runs it for you).", "Compare 'estimated rows' with 'actual rows' in EXPLAIN ANALYZE to spot bad estimates.", "After loading or changing lots of data, run ANALYZE."], "mistake": "Bulk-loading a table and querying it straight away. The planner still believes the table is tiny, or has the old mix of values, and may pick a poor plan.", "play": "EXPLAIN SELECT * FROM appointments WHERE status = 'no_show';\nANALYZE appointments;\nEXPLAIN SELECT * FROM appointments WHERE status = 'no_show';", "play_ds": "clinic", "variants": [{ "label": "no statistics yet", "say": "The table was just loaded and never analysed. The planner has to guess how many rows say `error`, and its guess is far from the real 10." }, { "label": "after ANALYZE", "pre": "ANALYZE events;", "pre_say": "We run **ANALYZE**. PostgreSQL samples the table and writes down how often each value appears.", "say": "ANALYZE counted the values. The planner now knows `error` is rare (10 of 5,000 rows) and its estimate matches reality." }], "say": { "done": "Same query, same data, same rows. Only the statistics changed, and with them the planner's estimate and plan." }, "quiz": [{ "q": "What does the planner use to estimate how many rows `kind = 'error'` matches?", "opts": ["Statistics gathered by ANALYZE", "It counts the rows first", "The size of the index"], "a": 0, "why": "Counting first would cost as much as running the query. The planner relies on the sampled statistics ANALYZE stored." }, { "q": "After ANALYZE, what share of `events` does pg_stats record for kind = 'error'?", "opts": ["0.002 (10 of 5,000 rows)", "0.5 (one of two kinds)", "0.02"], "a": 0, "why": "ANALYZE samples the table and stores the most common values with their frequencies. 'error' is every 500th row, 0.002, so the planner now expects about 10 rows instead of guessing.", "run": "ANALYZE events;\nSELECT u.f FROM pg_stats, unnest(most_common_vals::text::text[], most_common_freqs) AS u(v, f)\nWHERE tablename = 'events' AND attname = 'kind' AND u.v = 'error';\n", "rows": [["0.002"]] }] }, "nested-loop-join": { "id": "nested-loop-join", "title": "Nested loop join: compare every pair", "sim": "joinalg", "algo": "nested", "keywords": ["nested loop", "join algorithm", "inner loop", "outer loop"], "setup": "CREATE TABLE riders (rider_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE trips (trip_id integer PRIMARY KEY, rider_id integer NOT NULL, km integer NOT NULL);\nINSERT INTO riders VALUES (1, 'Asha'), (2, 'Bram'), (3, 'Chen'), (4, 'Dee');\nINSERT INTO trips VALUES (10, 3, 12), (11, 1, 5), (12, 3, 8), (13, 4, 20), (14, 2, 3), (15, 1, 9);\nANALYZE riders; ANALYZE trips;\n", "sql": "SELECT r.name, t.km\nFROM trips t\nJOIN riders r ON r.rider_id = t.rider_id;\n", "what": "A nested loop join takes each row of one side (the outer) and, for each, runs through the other side (the inner) looking for matches. It's two loops, one inside the other.", "need": "It is the simplest join and the best one when the outer side has few rows and the inner side can be searched quickly, especially with an index on the join column.", "analogy": "Checking a short guest list against a club's members: for each guest, read down the member list looking for them.", "how": ["Read one outer row.", "Run through the inner side and compare each row's key.", "Every match becomes a joined row.", "Move to the next outer row and repeat; comparisons = outer rows × inner rows (unless an index shortens the inner search)."], "takeaways": ["Cost grows with outer × inner, so it suits small inputs.", "With an index on the inner join column, each inner search is a quick lookup.", "It is the only algorithm that works for any join condition, not just equality.", "EXPLAIN shows it as `Nested Loop`, with the inner side's `loops` count."], "mistake": "Letting a nested loop run on two big tables because the planner underestimated the outer side. Stale statistics are the usual cause.", "play": "SET enable_hashjoin = off; SET enable_mergejoin = off;\nEXPLAIN ANALYZE SELECT * FROM doctors d JOIN appointments a ON a.doctor_id = d.doctor_id;\nRESET ALL;", "play_ds": "clinic", "quiz": [{ "q": "Outer side 6 rows, inner side 4 rows, no index. How many key comparisons?", "opts": ["24", "10", "6"], "a": 0, "why": "Each of the 6 outer rows is compared with all 4 inner rows: 6 × 4 = 24." }, { "q": "The loop compares 6 trips with 4 riders, 24 pairs. How many pairs come out of the join?", "opts": ["4", "6", "24"], "a": 1, "why": "Each trip has exactly one rider, so 6 pairs match. The nested loop does 24 comparisons to find those 6, which is why it is only cheap when one side is small.", "run": "SELECT count(*) FROM trips t JOIN riders r USING (rider_id);\n", "rows": [["6"]] }] }, "hash-join": { "id": "hash-join", "title": "Hash join: build a lookup table, then probe it", "sim": "joinalg", "algo": "hash", "keywords": ["hash join", "hash table", "build", "probe", "buckets"], "setup": "CREATE TABLE riders (rider_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE trips (trip_id integer PRIMARY KEY, rider_id integer NOT NULL, km integer NOT NULL);\nINSERT INTO riders VALUES (1, 'Asha'), (2, 'Bram'), (3, 'Chen'), (4, 'Dee'), (5, 'Eli'), (6, 'Fern');\nINSERT INTO trips VALUES (10, 3, 12), (11, 1, 5), (12, 3, 8), (13, 4, 20), (14, 2, 3), (15, 1, 9), (16, 6, 14), (17, 9, 2);\nANALYZE riders; ANALYZE trips;\n", "sql": "SELECT r.name, t.km\nFROM trips t\nJOIN riders r ON r.rider_id = t.rider_id;\n", "what": "A hash join reads the smaller side once and builds a hash table from it, keyed on the join column. Then it reads the other side and, for each row, looks only in the one bucket where a match could be.", "need": "For big joins on equality it is usually the fastest algorithm: each side is read once, and each lookup checks only a few rows instead of the whole other table.", "analogy": "Sorting a pile of letters into pigeonholes by surname initial, then handing out parcels: for a parcel to 'Okafor' you look only in the O hole.", "how": ["**Build**: read the inner (smaller) side and put each row in a bucket by hashing its key.", "**Probe**: read the outer side; hash each row's key to find its bucket.", "Compare only with the rows in that bucket.", "Equal keys always hash to the same bucket, so no match is missed."], "takeaways": ["Works only for equality joins.", "Each side is read once: cost grows with inner + outer, not inner × outer.", "The hash table must fit in `work_mem`, or it spills to disk in batches.", "EXPLAIN shows `Hash Join` above a `Hash` node, with its bucket count."], "mistake": "Expecting a hash join for `ON a.x < b.y`. Hashing only helps with equality; other conditions need a nested loop.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT p.name, sum(i.quantity) FROM order_items i JOIN products p ON p.product_id = i.product_id\nGROUP BY p.name;", "play_ds": "shop", "quiz": [{ "q": "Why can a hash join skip most comparisons?", "opts": ["A row can only match rows in its own bucket", "It sorts both sides first", "It uses the primary key index"], "a": 0, "why": "Equal keys produce equal hashes, so they land in the same bucket. Rows in other buckets can't match and are never looked at." }, { "q": "Trip 17 has rider_id 9, and there is no rider 9. How many rows does the inner join return?", "opts": ["8", "7", "6"], "a": 1, "why": "All 8 trips probe the hash table. Trip 17 finds nothing in rider 9's bucket, so it drops out and 7 rows remain.", "run": "SELECT count(*) FROM trips t JOIN riders r USING (rider_id);\n", "rows": [["7"]] }] }, "merge-join": { "id": "merge-join", "title": "Merge join: zip two sorted lists", "sim": "joinalg", "algo": "merge", "keywords": ["merge join", "sort merge", "sorted input", "zip"], "setup": "CREATE TABLE riders (rider_id integer PRIMARY KEY, name text NOT NULL);\nCREATE TABLE trips (trip_id integer PRIMARY KEY, rider_id integer NOT NULL, km integer NOT NULL);\nINSERT INTO riders VALUES (1, 'Asha'), (2, 'Bram'), (3, 'Chen'), (4, 'Dee'), (5, 'Eli');\nINSERT INTO trips VALUES (10, 3, 12), (11, 1, 5), (12, 3, 8), (13, 5, 20), (14, 1, 3), (15, 6, 9);\nANALYZE riders; ANALYZE trips;\n", "sql": "SELECT r.name, t.km\nFROM riders r\nJOIN trips t ON t.rider_id = r.rider_id;\n", "what": "A merge join needs both inputs sorted on the join key. It walks down both lists at once with two pointers, always moving the one with the smaller key, and pairs rows when the keys are equal.", "need": "When both sides are already in order (from an index or an earlier sort), a merge join reads each side once and makes very few comparisons.", "analogy": "Two queues of people sorted by ticket number meeting at a door: whoever has the lower number steps forward; when two numbers match, they go in together.", "how": ["Sort both sides by the join key (or read them in order from an index).", "Compare the two current rows.", "If one key is smaller, move that side's pointer down.", "If the keys are equal, pair the rows, then move on."], "takeaways": ["Needs equality and sorted input.", "Each side is read once after sorting.", "Excellent when indexes already provide the order, or for very large joins.", "EXPLAIN shows `Merge Join`, often above `Sort` nodes."], "mistake": "Forgetting that the sort itself costs something. If neither side is already in order, sorting both may cost more than a hash join.", "play": "SET enable_hashjoin = off; SET enable_nestloop = off;\nEXPLAIN ANALYZE SELECT * FROM employees e JOIN departments d ON d.dept_id = e.dept_id;\nRESET ALL;", "play_ds": "staff", "quiz": [{ "q": "In a merge join, the left key is 4 and the right key is 6. What happens next?", "opts": ["The left pointer moves down", "The right pointer moves down", "Both rows are joined"], "a": 0, "why": "4 is smaller, and the right side only gets bigger from here, so nothing on the right can match 4. The left side moves on." }, { "q": "How many rows does joining these trips and riders produce?", "opts": ["6", "5", "4"], "a": 1, "why": "Walking both sorted lists: riders 1, 3 and 5 match five trips, rider 6 has no rider row, and riders 2 and 4 have no trips. Five matches.", "run": "SELECT count(*) FROM trips t JOIN riders r USING (rider_id);\n", "rows": [["5"]] }] }, "explain-analyze": { "id": "explain-analyze", "title": "EXPLAIN ANALYZE: estimates against reality", "sim": "plans", "walk": true, "keywords": ["explain analyze", "buffers", "actual rows", "estimated rows", "timing"], "setup": "CREATE TABLE parcels (\n  parcel_id  integer PRIMARY KEY,\n  depot      text NOT NULL,\n  weight_g   integer NOT NULL\n);\nINSERT INTO parcels SELECT g, 'depot-' || (1 + g % 8), 100 + (g * 53) % 4900 FROM generate_series(1, 3200) g;\nANALYZE parcels;\n", "sql": "SELECT depot, count(*) AS heavy\nFROM parcels\nWHERE weight_g > 4500\nGROUP BY depot\nORDER BY heavy DESC;\n", "what": "`EXPLAIN ANALYZE` runs the query and reports, for every plan node, the rows it really produced, how many times it ran, and how long it took. With `BUFFERS` it also reports the pages each node touched.", "need": "`EXPLAIN` alone shows the planner's guesses. ANALYZE shows the truth, and the gap between the two is where most slow queries are explained.", "analogy": "A recipe's 'serves 4, 30 minutes' against actually cooking it with a stopwatch and counting the plates.", "how": ["Each node shows estimated rows (from statistics) and actual rows (counted while running).", "`loops` says how many times a node ran; actual rows are per loop.", "`Buffers: shared hit/read` counts pages found in memory or read from disk.", "Times are cumulative: a parent's time includes its children's."], "takeaways": ["Look first for nodes where estimated and actual rows differ hugely.", "Pages read (buffers) is a steadier measure than milliseconds.", "ANALYZE executes the query, including writes.", "Run it more than once: the first run may read from disk, later ones from memory."], "mistake": "Comparing two queries by milliseconds from a single run. Times wobble; pages read and actual rows don't.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT kind, count(*) FROM accounts GROUP BY kind;", "play_ds": "bank", "variants": [{ "label": "as written", "walk": "The leaf reads `parcels`. Compare its **estimated** rows with the **actual** rows it produced: here the statistics were good, so they are close." }], "quiz": [{ "q": "A node shows 'rows 5 (estimated 5000)'. What does that suggest?", "opts": ["The statistics are wrong, and the plan may be built on a bad guess", "The query returned too few rows", "Nothing: estimates are always rough"], "a": 0, "why": "A thousandfold miss can push the planner to the wrong join or scan. Running ANALYZE, or improving statistics, is the usual fix." }, { "q": "How many parcels does depot-3 really hold, the 'actual rows' EXPLAIN ANALYZE would report?", "opts": ["400", "3,200", "8"], "a": 0, "why": "3,200 parcels spread evenly over 8 depots is 400 each. Fresh statistics estimate about the same, so here estimate and reality agree.", "run": "SELECT count(*) FROM parcels WHERE depot = 'depot-3';\n", "rows": [["400"]] }] }, "query-performance": { "id": "query-performance", "title": "Query performance: find the slow part, fix it", "sim": "plans", "keywords": ["performance", "slow query", "tuning", "expression index", "sargable"], "setup": "CREATE TABLE accounts (\n  account_id  integer PRIMARY KEY,\n  email       text NOT NULL,\n  plan        text NOT NULL\n);\nINSERT INTO accounts SELECT g, CASE WHEN g % 2 = 0 THEN 'User' ELSE 'user' END || g || '@Mail.test', CASE WHEN g % 5 = 0 THEN 'pro' ELSE 'free' END FROM generate_series(1, 4000) g;\nCREATE INDEX accounts_email ON accounts (email);\nANALYZE accounts;\n", "sql": "SELECT account_id, plan\nFROM accounts\nWHERE lower(email) = 'user1234@mail.test';\n", "what": "Making a query fast means finding where its work goes (with EXPLAIN ANALYZE) and removing it: usually by letting an index do the searching, reading fewer rows, or asking a narrower question.", "need": "Here an index on `email` exists, yet the query reads the whole table. Wrapping the column in `lower()` hides it from the index.", "analogy": "A phone book sorted by surname can't help you find people by their surname spelled backwards, even though the surnames are all there.", "how": ["Run EXPLAIN (ANALYZE, BUFFERS) and find the node that reads the most pages or rows.", "Ask why: here, `lower(email)` doesn't match the index on `email`.", "Fix the cause: an index on the expression `lower(email)`.", "Measure again, and check the answer didn't change."], "takeaways": ["Measure first; never guess.", "A function on a column blocks a plain index on it: index the expression or rewrite the test.", "Select only the rows and columns you need.", "Each fix is a trade-off: an extra index costs space and write time."], "mistake": "Adding indexes until a query is fast without checking which one the plan actually uses. Unused indexes still slow every write.", "play": "EXPLAIN (ANALYZE, BUFFERS)\nSELECT * FROM customers WHERE lower(email) LIKE 'a%';", "play_ds": "shop", "variants": [{ "label": "index on email", "say": "There is an index on `email`, but the query tests `lower(email)`. The index can't answer that, so PostgreSQL reads all 4,000 rows." }, { "label": "index on lower(email)", "pre": "CREATE INDEX accounts_email_lower ON accounts (lower(email)); ANALYZE accounts;", "pre_say": "We build an index on the expression `lower(email)`, the exact thing the query tests.", "say": "An index on the expression `lower(email)` matches the query exactly. PostgreSQL now reads a few pages." }], "say": { "done": "Same row, far fewer pages. The fix wasn't 'add an index': one already existed. It was making the index match what the query actually asks." }, "quiz": [{ "q": "With only an index on `email`, which test can use it?", "opts": ["email = 'User1234@Mail.test'", "lower(email) = 'user1234@mail.test'", "email LIKE '%@Mail.test'"], "a": 0, "why": "The index holds email exactly as stored, sorted. A function on the column or a leading wildcard means the stored order can't be used." }, { "q": "Emails are stored with capitals, like 'User42@Mail.test'. How many rows does `WHERE email = 'user42@mail.test'` find?", "opts": ["1", "0", "2"], "a": 1, "why": "Text equality is exact, so the lower-case search matches nothing. Compare `lower(email)`, and give it an index on `lower(email)` so it stays fast.", "run": "SELECT count(*) FROM accounts WHERE email = 'user42@mail.test';\n", "rows": [["0"]] }] }, "acid": { "id": "acid", "title": "ACID: all of it, or none of it", "sim": "versions", "keywords": ["acid", "atomicity", "consistency", "isolation", "durability"], "setup": "CREATE TABLE accounts (\n  id       integer PRIMARY KEY,\n  owner    text NOT NULL,\n  balance  integer NOT NULL CHECK (balance >= 0)\n);\nINSERT INTO accounts VALUES (1, 'Ada', 60), (2, 'Bo', 40);\n", "sql": "BEGIN;\nUPDATE accounts SET balance = balance + 80 WHERE id = 2;\nUPDATE accounts SET balance = balance - 80 WHERE id = 1;\nSELECT * FROM accounts;\nROLLBACK;\nSELECT * FROM accounts;\n", "intro": "Ada has 60 and tries to send Bo 80. A transfer is two changes: add to Bo, take from Ada. Watch what happens when the second one breaks a rule.", "what": "ACID names four promises a database makes about a transaction: **Atomic** (all its changes happen or none do), **Consistent** (it never leaves a rule broken), **Isolated** (others don't see it half done) and **Durable** (once committed, it survives a crash).", "need": "Real work takes several statements. Without these promises, a crash or a broken rule halfway through leaves money added on one side and never taken from the other.", "analogy": "Paying at a shop counter: either you get the item and the shop gets your money, or neither happens. Nobody walks out with only half of the deal.", "how": ["`BEGIN` starts a transaction.", "Each change writes a new row version, marked as not committed yet.", "If any statement fails, the whole transaction is marked failed.", "`ROLLBACK` (or a crash) means none of its versions ever count; `COMMIT` makes them all count at once."], "takeaways": ["Atomic: all or nothing.", "Consistent: rules like CHECK hold before and after.", "Isolated: others don't see half-done work.", "Durable: a commit is written to the WAL before PostgreSQL says OK."], "mistake": "Running the two halves of a transfer as two separate statements with no BEGIN. Each one commits on its own, so a failure in the middle leaves the money half moved.", "play": "BEGIN;\nUPDATE accounts SET balance = balance - 50 WHERE account_id = 101;\nUPDATE accounts SET balance = balance + 50 WHERE account_id = 103;\nSELECT account_id, balance FROM accounts WHERE account_id IN (101, 103);\nROLLBACK;", "play_ds": "bank", "steps": [{ "say": "The transfer starts. From here until COMMIT, the changes belong to one transaction.", "expect": "ok" }, { "say": "Bo gets +80. PostgreSQL doesn't overwrite Bo's row: it writes a **new version** (120) and stamps the old one (40) as ended by this transaction. Another session still sees 40.", "expect": "ok" }, { "say": "Taking 80 from Ada would leave -20, which breaks the `balance >= 0` CHECK. PostgreSQL refuses, and the **whole transaction** is now failed.", "why": "That's atomicity: the database won't let half a transfer through. Bo's +80 is stuck inside a transaction that can no longer commit.", "expect": "error" }, { "say": "Even reading is refused now. A failed transaction accepts only ROLLBACK.", "expect": "error" }, { "say": "Rollback. Nothing is erased: the transaction is just marked as rolled back, so Bo's 120 version never counts for anyone.", "expect": "ok" }, { "say": "Ada still has 60, Bo still has 40. The broken transfer left no trace in the answer.", "expect": "ok" }], "quiz": [{ "q": "Inside a transaction, the second of three UPDATEs fails. What happens to the first one?", "opts": ["It stays, because it already ran", "It is undone along with everything else", "It is kept only if you COMMIT anyway"], "a": 1, "why": "Atomic means all or nothing. After an error the transaction can only be rolled back, and even COMMIT turns into a rollback." }, { "q": "Ada has 60. What does `UPDATE accounts SET balance = balance - 80 WHERE id = 1` do?", "opts": ["Sets her balance to -20", "Fails: the CHECK (balance >= 0) rule refuses it", "Sets her balance to 0"], "a": 1, "why": "Consistency: the CHECK constraint is checked on every new row, and -20 breaks it. The statement fails and changes nothing.", "run": "UPDATE accounts SET balance = balance - 80 WHERE id = 1;\n", "error": "violates check constraint" }] }, "transactions": { "id": "transactions", "title": "Transactions: several changes, one decision", "sim": "versions", "keywords": ["transaction", "begin", "commit", "xid", "unit of work"], "setup": "CREATE TABLE accounts (\n  id       integer PRIMARY KEY,\n  owner    text NOT NULL,\n  balance  integer NOT NULL CHECK (balance >= 0)\n);\nINSERT INTO accounts VALUES (1, 'Ada', 100), (2, 'Bo', 50);\n", "sql": "BEGIN;\nUPDATE accounts SET balance = balance - 30 WHERE id = 1;\nUPDATE accounts SET balance = balance + 30 WHERE id = 2;\nSELECT sum(balance) AS total FROM accounts;\nCOMMIT;\n", "what": "A transaction groups statements so they succeed or fail together. PostgreSQL gives it a number, the **transaction id**, and stamps that id on every row version it writes.", "need": "Moving money, placing an order with its items, or renaming something used in two tables are all several statements that only make sense as a whole.", "analogy": "Writing a cheque: you can fill in the amount, the name and the date, but nothing happens until you sign it. COMMIT is the signature.", "how": ["`BEGIN` opens the transaction.", "The first change gets it a transaction id.", "Each change writes versions stamped with that id; others can't see them yet.", "`COMMIT` marks the id as committed, and all its versions count at the same moment."], "takeaways": ["A statement outside BEGIN is its own one-statement transaction.", "Every version records which transaction made it (xmin) and which ended it (xmax).", "Inside the transaction you see your own changes; others don't until COMMIT.", "Keep transactions short: they hold locks and keep old versions alive."], "mistake": "Leaving a transaction open while waiting for a user to click something. Its locks and old row versions stay around until it ends.", "play": "BEGIN;\nUPDATE accounts SET balance = balance - 25 WHERE account_id = 102;\nUPDATE accounts SET balance = balance + 25 WHERE account_id = 105;\nSELECT txid_current_if_assigned() AS my_transaction;\nCOMMIT;", "play_ds": "bank", "steps": [{ "say": "The transaction opens. It has no id yet: PostgreSQL hands one out at the first change.", "expect": "ok" }, { "say": "Ada's -30 is written as a new version stamped with this transaction's id. The old version (100) is marked as ended by the same id.", "expect": "ok" }, { "say": "Bo's +30, same transaction. Two rows now have new, uncommitted versions.", "expect": "ok" }, { "say": "Inside the transaction the money adds up: 150 in total. This session sees its own changes; another session would still see the old 100 and 50.", "expect": "ok" }, { "say": "Commit. Both new versions become visible to everyone **at the same instant**. There is no moment where Ada has paid and Bo hasn't been paid.", "expect": "ok" }], "quiz": [{ "q": "Session A has updated a row but not committed. What does session B see?", "opts": ["The new value", "The old value", "An error until A commits"], "a": 1, "why": "B reads the last committed version. A's new version is stamped with a transaction that hasn't committed, so it doesn't count for B yet." }, { "q": "Ada sends Bo 30 in one transaction. What is `sum(balance)` after COMMIT?", "opts": ["150", "120", "180"], "a": 0, "why": "30 leaves Ada and 30 reaches Bo in the same transaction, so the total is still 100 + 50 = 150. Nobody can ever see the moment in between.", "run": "BEGIN;\nUPDATE accounts SET balance = balance - 30 WHERE id = 1;\nUPDATE accounts SET balance = balance + 30 WHERE id = 2;\nCOMMIT;\nSELECT sum(balance) FROM accounts;\n", "rows": [["150"]] }] }, "commit-rollback": { "id": "commit-rollback", "title": "COMMIT, ROLLBACK and savepoints", "mistake": "Thinking ROLLBACK TO SAVEPOINT ends the transaction. It only rewinds to the savepoint; the transaction is still open, holding its locks, until you COMMIT or ROLLBACK.", "sim": "versions", "keywords": ["commit", "rollback", "savepoint", "rollback to savepoint", "subtransaction"], "setup": "CREATE TABLE accounts (\n  id       integer PRIMARY KEY,\n  owner    text NOT NULL,\n  balance  integer NOT NULL CHECK (balance >= 0)\n);\nINSERT INTO accounts VALUES (1, 'Ada', 100), (2, 'Bo', 50);\n", "sql": "BEGIN;\nUPDATE accounts SET balance = balance - 20 WHERE id = 1;\nSAVEPOINT before_fee;\nUPDATE accounts SET balance = balance - 500 WHERE id = 1;\nROLLBACK TO SAVEPOINT before_fee;\nUPDATE accounts SET balance = balance + 20 WHERE id = 2;\nCOMMIT;\nSELECT * FROM accounts;\n", "what": "`COMMIT` makes a transaction's changes permanent and visible. `ROLLBACK` throws them all away. A `SAVEPOINT` is a bookmark inside a transaction: `ROLLBACK TO SAVEPOINT` undoes only what came after it.", "need": "Sometimes one step can fail and you'd rather skip it than lose everything. Savepoints let a long transaction recover from a small mistake.", "analogy": "A video game checkpoint. Fall off the cliff and you restart from the checkpoint, not from the start of the game.", "how": ["`COMMIT`: the transaction id is recorded as committed.", "`ROLLBACK`: it's recorded as rolled back; its versions are simply ignored.", "`SAVEPOINT name` starts a sub-transaction with its own id.", "`ROLLBACK TO name` marks only that sub-transaction as rolled back."], "takeaways": ["Rollback is cheap: nothing is copied back, the versions just stop counting.", "An error inside a transaction fails it; a savepoint lets you recover.", "Savepoints have their own ids, visible in xmin.", "VACUUM later frees the space of rolled-back versions."], "play": "BEGIN;\nDELETE FROM transfers WHERE amount < 100;\nSELECT count(*) FROM transfers;\nROLLBACK;\nSELECT count(*) FROM transfers;", "play_ds": "bank", "steps": [{ "say": "The transaction starts.", "expect": "ok" }, { "say": "Ada pays 20. A new version (80) is written, not committed yet.", "expect": "ok" }, { "say": "A savepoint called `before_fee`. Work after it runs in a sub-transaction with its own id.", "expect": "ok" }, { "say": "A 500 fee would push Ada below zero. The CHECK refuses it and the transaction is failed.", "expect": "error" }, { "say": "Back to the savepoint. Only the failed fee is undone; Ada's -20 from before the savepoint is still there, and the transaction is usable again.", "expect": "ok" }, { "say": "Bo receives the 20.", "expect": "ok" }, { "say": "Commit. The -20 and +20 become visible together.", "expect": "ok" }, { "say": "Ada 80, Bo 70: the fee never happened, the transfer did.", "expect": "ok" }], "quiz": [{ "q": "After `ROLLBACK TO SAVEPOINT s`, what is undone?", "opts": ["The whole transaction", "Only the work done after s", "Only the last statement"], "a": 1, "why": "A savepoint is a bookmark. Rolling back to it discards what came after and keeps what came before." }, { "q": "Ada has 100. BEGIN; take 20; SAVEPOINT s; take 10; ROLLBACK TO SAVEPOINT s; COMMIT. What is her balance?", "opts": ["70", "80", "100"], "a": 1, "why": "Rolling back to s undoes only the 10 taken after it. The 20 taken before the savepoint is kept and committed.", "run": "BEGIN;\nUPDATE accounts SET balance = balance - 20 WHERE id = 1;\nSAVEPOINT s;\nUPDATE accounts SET balance = balance - 10 WHERE id = 1;\nROLLBACK TO SAVEPOINT s;\nCOMMIT;\nSELECT balance FROM accounts WHERE id = 1;\n", "rows": [["80"]] }] }, "isolation-levels": { "id": "isolation-levels", "title": "Isolation levels: how much you see of others", "sim": "sessions", "engine": "model", "keywords": ["isolation level", "read committed", "repeatable read", "serializable", "snapshot"], "setup": "CREATE TABLE stock (\n  id    integer PRIMARY KEY,\n  item  text NOT NULL,\n  qty   integer NOT NULL CHECK (qty >= 0)\n);\nINSERT INTO stock VALUES (1, 'mug', 5), (2, 'cap', 2);\n", "sql": "A: BEGIN ISOLATION LEVEL REPEATABLE READ;\nA: SELECT * FROM stock;\nB: UPDATE stock SET qty = 0 WHERE id = 1;\nA: SELECT * FROM stock;\nA: COMMIT;\nA: SELECT * FROM stock;\n", "intro": "Session A runs a report under REPEATABLE READ. Session B sells all the mugs in the middle of it.", "what": "An isolation level decides which other transactions' changes your transaction can see. PostgreSQL offers **READ COMMITTED** (the default: each statement sees what was committed when it started), **REPEATABLE READ** (the whole transaction sees one snapshot) and **SERIALIZABLE** (like REPEATABLE READ, plus checks that the result matches some one-at-a-time order).", "need": "A report that reads the same table twice should usually give consistent numbers. Stricter levels give that, at the cost of some transactions being told to retry.", "analogy": "READ COMMITTED is glancing at a live scoreboard each time you look. REPEATABLE READ is taking a photo of it at the start and reading only the photo.", "how": ["Every statement reads through a **snapshot**: a list of which transactions count as committed.", "READ COMMITTED takes a new snapshot for every statement.", "REPEATABLE READ takes one at the first statement and keeps it.", "SERIALIZABLE also watches for read/write patterns that no serial order could produce, and cancels one transaction if it finds one."], "takeaways": ["Default is READ COMMITTED.", "REPEATABLE READ: same query, same answer, for the whole transaction.", "Stricter levels may fail with a serialization error: retry the transaction.", "PostgreSQL never shows uncommitted data at any level."], "mistake": "Switching everything to SERIALIZABLE without retry logic. Some transactions will fail with a serialization error and must be run again.", "play": "BEGIN ISOLATION LEVEL REPEATABLE READ;\nSELECT current_setting('transaction_isolation');\nSELECT sum(balance) FROM accounts;\nCOMMIT;", "play_ds": "bank", "steps": [{ "say": "A starts under **REPEATABLE READ**.", "expect": "ok" }, { "say": "A's first read takes its snapshot: 5 mugs, 2 caps. Everything A reads from now on comes from this snapshot.", "expect": "ok" }, { "say": "B, outside any transaction, sells every mug and commits at once. The table now has a newer version: 0 mugs.", "expect": "ok" }, { "say": "A reads again and still sees **5 mugs**. B's version was made by a transaction that wasn't committed when A's snapshot was taken, so it doesn't count for A.", "expect": "ok" }, { "say": "A commits. Its snapshot is gone.", "expect": "ok" }, { "say": "A new statement, outside the transaction, takes a fresh snapshot: now it sees 0 mugs.", "expect": "ok" }], "quiz": [{ "q": "Under READ COMMITTED, A reads a row, B updates and commits it, then A reads it again in the same transaction. What does A see the second time?", "opts": ["The old value", "B's new value", "An error"], "a": 1, "why": "READ COMMITTED takes a new snapshot for each statement, so the second read sees B's committed change." }, { "q": "What isolation level does a new PostgreSQL transaction get by default?", "opts": ["READ UNCOMMITTED", "READ COMMITTED", "SERIALIZABLE"], "a": 1, "why": "Unless you ask for another level, each statement sees the data committed before it started: READ COMMITTED.", "run": "SHOW transaction_isolation;\n", "rows": [["read committed"]] }] }, "dirty-reads": { "id": "dirty-reads", "title": "Dirty reads: never in PostgreSQL", "mistake": "Choosing READ UNCOMMITTED to make reads faster or avoid waiting. In PostgreSQL readers never wait for writers anyway, and the level quietly behaves as READ COMMITTED.", "sim": "sessions", "engine": "model", "keywords": ["dirty read", "read uncommitted", "uncommitted data"], "setup": "CREATE TABLE accounts (\n  id       integer PRIMARY KEY,\n  owner    text NOT NULL,\n  balance  integer NOT NULL\n);\nINSERT INTO accounts VALUES (1, 'Ada', 100), (2, 'Bo', 50);\n", "sql": "A: BEGIN ISOLATION LEVEL READ UNCOMMITTED;\nB: BEGIN;\nB: UPDATE accounts SET balance = 0 WHERE id = 1;\nA: SELECT * FROM accounts;\nB: ROLLBACK;\nA: SELECT * FROM accounts;\nA: COMMIT;\n", "intro": "A asks for the loosest level, READ UNCOMMITTED. B empties Ada's account, then changes its mind.", "what": "A **dirty read** is reading another transaction's change before it commits. If that transaction then rolls back, you acted on data that never existed. The SQL standard allows it under READ UNCOMMITTED; **PostgreSQL never does it**: READ UNCOMMITTED behaves exactly like READ COMMITTED.", "need": "Knowing which anomalies your database allows tells you which bugs you can get. In PostgreSQL, this one is off the list.", "analogy": "Overhearing someone drafting an email and acting on it, before they delete the draft without sending it.", "how": ["B's change is a new version stamped with B's transaction id.", "A's snapshot only counts committed transactions.", "B's version is invisible to A, whatever level A asked for.", "When B rolls back, its version is ignored by everyone forever."], "takeaways": ["Dirty read = seeing uncommitted data.", "PostgreSQL never allows it.", "READ UNCOMMITTED is accepted but acts as READ COMMITTED.", "Other databases do allow it; check before porting code."], "play": "BEGIN ISOLATION LEVEL READ UNCOMMITTED;\nSELECT current_setting('transaction_isolation');\nCOMMIT;", "play_ds": "bank", "steps": [{ "say": "A asks for READ UNCOMMITTED. PostgreSQL accepts the words but treats it as READ COMMITTED.", "expect": "ok" }, { "say": "B opens a transaction.", "expect": "ok" }, { "say": "B sets Ada's balance to 0: a new version, stamped with B's id, not committed.", "expect": "ok" }, { "say": "A reads and sees Ada's **100**, not 0. B's version belongs to a transaction that hasn't committed, so A skips it. No dirty read.", "expect": "ok" }, { "say": "B rolls back. The 0 version is marked as rolled back and will never be seen by anyone.", "expect": "ok" }, { "say": "A reads again: still 100. A never saw the balance that never really existed.", "expect": "ok" }, { "say": "A commits.", "expect": "ok" }], "quiz": [{ "q": "In PostgreSQL, a session sets READ UNCOMMITTED. Can it see another session's uncommitted change?", "opts": ["Yes, that's what the level is for", "No, it behaves like READ COMMITTED", "Only for INSERTs"], "a": 1, "why": "PostgreSQL implements READ UNCOMMITTED as READ COMMITTED. Uncommitted versions are never visible to other sessions." }, { "q": "A session runs `BEGIN ISOLATION LEVEL READ UNCOMMITTED`. What does PostgreSQL do?", "opts": ["Refuses the command with an error", "Accepts the name but behaves as READ COMMITTED", "Accepts it, and dirty reads become possible"], "a": 1, "why": "SHOW reports 'read uncommitted', so the command is accepted. But PostgreSQL implements it as READ COMMITTED: you never see another session's uncommitted rows.", "run": "BEGIN ISOLATION LEVEL READ UNCOMMITTED;\nSHOW transaction_isolation;\n", "rows": [["read uncommitted"]] }] }, "non-repeatable-reads": { "id": "non-repeatable-reads", "title": "Non-repeatable reads: the same row, a new value", "mistake": "Reading a value, computing with it in the app, then writing it back, assuming it hasn't changed. Another session can commit in between; use REPEATABLE READ, SELECT … FOR UPDATE, or one UPDATE that computes in place (price = price + 6).", "sim": "sessions", "engine": "model", "keywords": ["non-repeatable read", "read committed", "fuzzy read"], "setup": "CREATE TABLE products (\n  id     integer PRIMARY KEY,\n  name   text NOT NULL,\n  price  integer NOT NULL\n);\nINSERT INTO products VALUES (1, 'kettle', 30), (2, 'toaster', 45);\n", "sql": "A: BEGIN;\nA: SELECT price FROM products WHERE id = 1;\nB: UPDATE products SET price = 36 WHERE id = 1;\nA: SELECT price FROM products WHERE id = 1;\nA: COMMIT;\n", "intro": "A builds an invoice under the default READ COMMITTED. Halfway through, B raises the kettle's price.", "what": "A **non-repeatable read** happens when a transaction reads the same row twice and gets different values, because another transaction changed it and committed in between.", "need": "An invoice that prints the price at the top and charges a different price at the bottom is a real bug. Knowing when it can happen tells you when to use REPEATABLE READ or lock the row.", "analogy": "Checking a shop's price tag, looking away, and finding someone has re-labelled it before you reach the till.", "how": ["READ COMMITTED takes a new snapshot at every statement.", "B's update commits between A's two reads.", "A's second statement has a newer snapshot that counts B as committed.", "So A sees the new price."], "takeaways": ["Allowed in READ COMMITTED, PostgreSQL's default.", "Prevented by REPEATABLE READ or SERIALIZABLE.", "Or read once and keep the value in your code.", "Or lock the row with SELECT … FOR UPDATE."], "play": "BEGIN;\nSELECT balance FROM accounts WHERE account_id = 101;\nSELECT balance FROM accounts WHERE account_id = 101;\nCOMMIT;", "play_ds": "bank", "steps": [{ "say": "A begins under READ COMMITTED.", "expect": "ok" }, { "say": "A reads the kettle: **30**.", "expect": "ok" }, { "say": "B changes it to 36 and commits straight away.", "expect": "ok" }, { "say": "A reads the same row again and gets **36**. Same transaction, same query, different answer: a non-repeatable read.", "why": "Each statement under READ COMMITTED gets a fresh snapshot, and B committed before this one started.", "expect": "ok" }, { "say": "A commits. Under REPEATABLE READ, both reads would have said 30.", "expect": "ok" }], "quiz": [{ "q": "Which isolation level stops the second read from seeing 36?", "opts": ["READ UNCOMMITTED", "READ COMMITTED", "REPEATABLE READ"], "a": 2, "why": "REPEATABLE READ keeps the first snapshot for the whole transaction, so A keeps seeing 30." }, { "q": "Under READ COMMITTED, A reads the kettle at 30, B commits 36, A reads again. What does A see?", "opts": ["30", "36", "An error"], "a": 1, "why": "Each statement under READ COMMITTED takes a fresh look at committed data, so the second read sees B's 36. That changed answer is the non-repeatable read." }] }, "phantom-reads": { "id": "phantom-reads", "title": "Phantom reads: new rows appear", "mistake": "Checking 'is the room free?' with a SELECT and then inserting the booking, assuming no one can insert in between. Two sessions can both see it free; let a unique constraint or SERIALIZABLE catch the clash.", "sim": "sessions", "engine": "model", "keywords": ["phantom read", "phantom", "range", "repeatable read"], "setup": "CREATE TABLE bookings (\n  id     integer PRIMARY KEY,\n  room   text NOT NULL,\n  night  integer NOT NULL\n);\nINSERT INTO bookings VALUES (1, 'Oak', 3), (2, 'Elm', 3), (3, 'Oak', 4);\n", "sql": "A: BEGIN;\nA: SELECT count(*) AS booked FROM bookings WHERE night = 3;\nB: INSERT INTO bookings VALUES (4, 'Ash', 3);\nA: SELECT count(*) AS booked FROM bookings WHERE night = 3;\nA: COMMIT;\n", "intro": "A counts the bookings for night 3. B adds one while A is still working.", "what": "A **phantom read** is when a transaction runs the same search twice and the second time finds rows that weren't there before (or loses some), because another transaction inserted or deleted rows that match.", "need": "Counting, summing or checking that something doesn't exist are all searches over a range. Phantoms make those answers change mid-transaction.", "analogy": "Counting the people in a room, turning to write the number down, and finding someone walked in meanwhile.", "how": ["A searches with a condition, not one row by id.", "B inserts a new row that matches the condition and commits.", "Under READ COMMITTED, A's next statement counts B as committed.", "The new row appears in A's answer: a phantom."], "takeaways": ["Phantoms are about new or removed rows, not changed ones.", "READ COMMITTED allows them.", "In PostgreSQL, REPEATABLE READ prevents them too: one snapshot for the whole transaction.", "The SQL standard would allow phantoms at REPEATABLE READ; PostgreSQL is stricter."], "play": "BEGIN ISOLATION LEVEL REPEATABLE READ;\nSELECT count(*) FROM transfers WHERE amount > 500;\nSELECT count(*) FROM transfers WHERE amount > 500;\nCOMMIT;", "play_ds": "bank", "steps": [{ "say": "A begins under READ COMMITTED.", "expect": "ok" }, { "say": "Night 3 has **2** bookings.", "expect": "ok" }, { "say": "B books room Ash for night 3 and commits.", "expect": "ok" }, { "say": "Same count, same transaction: now **3**. A row A had never seen appeared: a phantom.", "expect": "ok" }, { "say": "A commits. Under REPEATABLE READ in PostgreSQL, the second count would still have been 2.", "expect": "ok" }], "quiz": [{ "q": "What separates a phantom read from a non-repeatable read?", "opts": ["Phantoms are about new or deleted rows matching a search", "Phantoms only happen with DELETE", "There is no difference"], "a": 0, "why": "A non-repeatable read is a known row changing value. A phantom is the set of matching rows changing." }, { "q": "In PostgreSQL, which isolation level already stops phantom reads?", "opts": ["READ COMMITTED", "REPEATABLE READ", "None, you need a table lock"], "a": 1, "why": "PostgreSQL's REPEATABLE READ reads from one snapshot for the whole transaction, so rows inserted by others never appear in it. The SQL standard would allow phantoms there; PostgreSQL is stricter." }] }, "optimistic-locking": { "id": "optimistic-locking", "title": "Optimistic locking: check the version when you save", "sim": "versions", "keywords": ["optimistic locking", "version column", "lost update", "compare and set", "concurrency"], "setup": "CREATE TABLE products (\n  id       integer PRIMARY KEY,\n  name     text NOT NULL,\n  price    integer NOT NULL,\n  version  integer NOT NULL\n);\nINSERT INTO products VALUES (1, 'kettle', 30, 1), (2, 'toaster', 45, 1);\n", "sql": "SELECT * FROM products WHERE id = 1;\nUPDATE products SET price = 32, version = version + 1 WHERE id = 1 AND version = 1;\nUPDATE products SET price = 28, version = version + 1 WHERE id = 1 AND version = 1;\nSELECT * FROM products WHERE id = 1;\nUPDATE products SET price = 28, version = version + 1 WHERE id = 1 AND version = 2;\n", "intro": "Two shop managers, Ines and Ravi, both open the kettle's edit page. Their saves arrive one after the other over the same connection, so every step here is real PostgreSQL.", "what": "Optimistic locking lets everyone read freely and detects a clash at **save** time. Each row carries a `version` number; an update only applies `WHERE version = <the one you read>`, and bumps it. If someone saved first, your update matches 0 rows and you know to reload.", "need": "Web apps read a row, show a form for minutes, then save. Holding a database lock that long is impossible, but silently overwriting the other person's change (a **lost update**) is a bug.", "analogy": "Editing a shared document that says 'version 7'. When you save, the system checks it's still version 7; if someone saved version 8 meanwhile, it asks you to merge instead of overwriting.", "how": ["Read the row, including its version.", "Save with `UPDATE … SET …, version = version + 1 WHERE id = … AND version = <read>`.", "1 row updated: you won.", "0 rows updated: someone else saved first. Reload and try again."], "takeaways": ["No lock is held while the user thinks.", "The check and the write happen in one atomic UPDATE.", "Your code must look at the row count.", "Best when clashes are rare; under heavy contention, lock instead."], "mistake": "Ignoring the row count of the UPDATE. With 0 rows updated and no error, the save silently didn't happen.", "play": "UPDATE accounts SET balance = balance - 10, version = version + 1\nWHERE account_id = 101 AND version = 1\nRETURNING account_id, balance, version;", "play_ds": "bank", "steps": [{ "say": "Both managers loaded the kettle: price 30, **version 1**.", "expect": "ok" }, { "say": "Ines saves 32 first. Her `WHERE version = 1` matches, so the row gets a new version with price 32 and **version 2**.", "expect": "ok" }, { "say": "Ravi saves 28, still believing it's version 1. **0 rows updated**: the current version is 2. Ravi's save did nothing, and Ines's change survives.", "why": "Without the version check, Ravi's update would have silently replaced Ines's price: a lost update.", "expect": "ok" }, { "say": "Ravi's app sees 0 rows, reloads, and shows him the new price, 32, at version 2.", "expect": "ok" }, { "say": "Ravi decides 28 is still right and saves against version 2. This time it applies: version 3.", "expect": "ok" }], "quiz": [{ "q": "An optimistic-locking UPDATE reports 0 rows updated. What does it mean?", "opts": ["The row was deleted or someone saved a newer version first", "The database is locked", "The update will apply later"], "a": 0, "why": "The WHERE included the version you read. 0 rows means that version no longer exists, so the app must reload." }, { "q": "Two saves both use `WHERE id = 1 AND version = 1`: first price 32, then price 28. What is stored afterwards?", "opts": ["price 28, version 2", "price 32, version 2", "price 28, version 3"], "a": 1, "why": "The first save matches and bumps the version to 2. The second still says version = 1, matches no row, and changes nothing: 32 and version 2 stay.", "run": "UPDATE products SET price = 32, version = version + 1 WHERE id = 1 AND version = 1;\nUPDATE products SET price = 28, version = version + 1 WHERE id = 1 AND version = 1;\nSELECT price, version FROM products WHERE id = 1;\n", "rows": [["32", "2"]] }] }, "pessimistic-locking": { "id": "pessimistic-locking", "title": "Pessimistic locking: SELECT … FOR UPDATE", "sim": "sessions", "engine": "model", "keywords": ["pessimistic locking", "select for update", "row lock", "lock wait"], "setup": "CREATE TABLE seats (\n  id      integer PRIMARY KEY,\n  seat    text NOT NULL,\n  holder  text\n);\nINSERT INTO seats VALUES (1, '12A', NULL), (2, '12B', NULL);\n", "sql": "A: BEGIN;\nA: SELECT * FROM seats WHERE id = 1 FOR UPDATE;\nB: BEGIN;\nB: SELECT * FROM seats WHERE id = 1 FOR UPDATE;\nA: UPDATE seats SET holder = 'Ines' WHERE id = 1;\nA: COMMIT;\nB: ROLLBACK;\n", "intro": "Ines (A) and Ravi (B) both try to book seat 12A at the same moment.", "what": "Pessimistic locking takes a lock **before** changing a row, so nobody else can change it meanwhile. `SELECT … FOR UPDATE` reads rows and locks them until the transaction ends; anyone else who wants to lock or change them waits.", "need": "Booking the last seat, taking the last item in stock, moving money: when clashes are likely, it's simpler to make the second person wait than to detect and retry.", "analogy": "Picking up a dress in a shop to try it on. While you hold it, nobody else can buy it; they wait until you put it back or pay.", "how": ["`SELECT … FOR UPDATE` locks each row it returns. PostgreSQL writes the lock into the row's xmax.", "Another FOR UPDATE, UPDATE or DELETE on that row waits.", "When the lock holder commits or rolls back, the waiter wakes up.", "Under READ COMMITTED, the waiter reads the row's newest version."], "takeaways": ["Lock first, then change.", "Waiters queue; nobody overwrites anyone.", "Locks last until COMMIT or ROLLBACK.", "Lock rows in the same order everywhere, or risk deadlocks."], "mistake": "Locking rows and then waiting for user input. Everyone else queues behind your lock.", "play": "BEGIN;\nSELECT account_id, balance FROM accounts WHERE account_id = 101 FOR UPDATE;\nUPDATE accounts SET balance = balance - 5 WHERE account_id = 101;\nCOMMIT;", "play_ds": "bank", "steps": [{ "say": "A begins.", "expect": "ok" }, { "say": "A reads seat 12A **and locks it**. The row shows it's locked by A's transaction.", "expect": "ok" }, { "say": "B begins.", "expect": "ok" }, { "say": "B asks for the same lock and must **wait**. B is stuck on this line until A finishes.", "expect": "wait" }, { "say": "A books the seat for Ines.", "expect": "ok" }, { "say": "A commits and releases the lock. B wakes up and gets the row's **newest** version: 12A already belongs to Ines.", "expect": "ok" }, { "say": "B sees the seat is taken and gives up. No double booking.", "expect": "ok" }], "quiz": [{ "q": "B runs SELECT … FOR UPDATE on a row A has locked. What happens?", "opts": ["B gets an error at once", "B waits until A commits or rolls back", "B reads the row and continues"], "a": 1, "why": "Row locks make conflicting lockers and writers wait. B continues once A's transaction ends." }, { "q": "What does `FOR UPDATE SKIP LOCKED` do when another session holds a row?", "opts": ["Waits for the lock", "Leaves that row out and returns the next free one", "Raises an error at once"], "a": 1, "why": "SKIP LOCKED passes over rows someone else has locked. It's how many workers can each grab a different free seat or job without queuing behind each other." }] }, "deadlocks": { "id": "deadlocks", "title": "Deadlocks: two sessions waiting for each other", "sim": "sessions", "engine": "model", "keywords": ["deadlock", "lock order", "deadlock detected", "wait for graph"], "setup": "CREATE TABLE accounts (\n  id       integer PRIMARY KEY,\n  owner    text NOT NULL,\n  balance  integer NOT NULL\n);\nINSERT INTO accounts VALUES (1, 'Ada', 100), (2, 'Bo', 100);\n", "sql": "A: BEGIN;\nB: BEGIN;\nA: UPDATE accounts SET balance = balance - 10 WHERE id = 1;\nB: UPDATE accounts SET balance = balance - 20 WHERE id = 2;\nA: UPDATE accounts SET balance = balance + 10 WHERE id = 2;\nB: UPDATE accounts SET balance = balance + 20 WHERE id = 1;\nB: ROLLBACK;\nA: COMMIT;\n", "intro": "A moves 10 from Ada to Bo. At the same time, B moves 20 from Bo to Ada. They touch the same two rows in opposite orders.", "what": "A **deadlock** is two transactions each holding a lock the other needs. Neither can ever continue. PostgreSQL checks for this cycle and cancels one of them with `deadlock detected`.", "need": "Deadlocks show up under load in perfectly correct-looking code. Knowing the cause (opposite lock order) tells you the fix.", "analogy": "Two cars meeting on a one-lane bridge, each waiting for the other to reverse. Someone has to back out.", "how": ["A locks row 1. B locks row 2.", "A wants row 2: waits for B.", "B wants row 1: waits for A. That's a cycle.", "PostgreSQL's deadlock check cancels one transaction; the other continues."], "takeaways": ["Cause: locking the same rows in different orders.", "Fix: always lock in one order (for example, lowest id first).", "The cancelled transaction must be retried.", "Keep transactions short so locks are held briefly."], "mistake": "Treating `deadlock detected` as a bug in PostgreSQL. It's the database breaking a cycle your code created; retry, and fix the lock order.", "play": "BEGIN;\nUPDATE accounts SET balance = balance - 1 WHERE account_id = LEAST(101, 103);\nUPDATE accounts SET balance = balance + 1 WHERE account_id = GREATEST(101, 103);\nROLLBACK;", "play_ds": "bank", "steps": [{ "say": "A begins.", "expect": "ok" }, { "say": "B begins.", "expect": "ok" }, { "say": "A takes 10 from Ada: A now holds row 1.", "expect": "ok" }, { "say": "B takes 20 from Bo: B now holds row 2.", "expect": "ok" }, { "say": "A wants to pay Bo, but row 2 is B's. A **waits** for B.", "expect": "wait" }, { "say": "B wants to pay Ada, but row 1 is A's. B would wait for A, who waits for B: a cycle. PostgreSQL cancels B with **deadlock detected**. B's locks are released, so A wakes up and finishes its update.", "expect": "error" }, { "say": "B rolls back. Its app should retry the transfer.", "expect": "ok" }, { "say": "A commits: Ada 90, Bo 110. Had both sessions locked the lower id first, B would simply have waited.", "expect": "ok" }], "quiz": [{ "q": "What's the usual fix for deadlocks between two transfers?", "opts": ["Raise the lock timeout", "Lock the accounts in a fixed order, such as lowest id first", "Use READ UNCOMMITTED"], "a": 1, "why": "If every transaction locks rows in the same order, nobody can hold the second lock while waiting for the first, so a cycle can't form." }, { "q": "A transfer locks both accounts with `SELECT id FROM accounts WHERE id IN (2, 1) ORDER BY id FOR UPDATE`. In what order do the rows come back?", "opts": ["2, then 1", "1, then 2", "Any order"], "a": 1, "why": "ORDER BY id makes every transfer take the locks lowest id first, whatever order the ids were written in. With one fixed order, two transfers can't each hold what the other needs.", "run": "SELECT id FROM accounts WHERE id IN (2, 1) ORDER BY id FOR UPDATE;\n", "rows": [["1"], ["2"]] }] }, "mvcc": { "id": "mvcc", "title": "MVCC: readers never wait for writers", "sim": "versions", "keywords": ["mvcc", "multiversion concurrency control", "xmin", "xmax", "dead tuple", "vacuum", "row version"], "setup": "CREATE TABLE accounts (\n  id       integer PRIMARY KEY,\n  owner    text NOT NULL,\n  balance  integer NOT NULL\n);\nINSERT INTO accounts VALUES (1, 'Ada', 100), (2, 'Bo', 50);\n", "sql": "UPDATE accounts SET balance = 90 WHERE id = 1;\nBEGIN;\nUPDATE accounts SET balance = 80 WHERE id = 1;\nDELETE FROM accounts WHERE id = 2;\nROLLBACK;\nVACUUM accounts;\nSELECT * FROM accounts;\n", "what": "**Multi-Version Concurrency Control**: PostgreSQL never changes a row in place. An UPDATE writes a new version and stamps the old one as ended; a DELETE only stamps it. Each reader picks the versions its snapshot says are current.", "need": "Because old versions stay readable, a long report never blocks a writer and a writer never blocks a reader. The cost is old versions piling up until VACUUM clears them.", "analogy": "A notice board where you pin the new notice next to the old one and cross the old one out. Anyone mid-way through reading still sees the one they started on. A cleaner removes the crossed-out ones later.", "how": ["Every version stores xmin (the transaction that made it) and xmax (the one that ended it).", "UPDATE = new version + xmax on the old one.", "DELETE = xmax only. ROLLBACK = the transaction is marked rolled back; nothing is undone on disk.", "VACUUM frees versions no snapshot can see any more."], "takeaways": ["Readers don't block writers; writers don't block readers.", "Writers still block writers on the same row.", "Every update leaves an old version behind.", "Autovacuum keeps this tidy; heavy-update tables need it to keep up."], "mistake": "Updating every row of a huge table in one go. You've just doubled the table's size on disk until VACUUM catches up.", "play": "SELECT ctid, xmin, xmax, account_id, balance FROM accounts WHERE account_id IN (101, 102);\nUPDATE accounts SET balance = balance WHERE account_id = 101;\nSELECT ctid, xmin, xmax, account_id, balance FROM accounts WHERE account_id IN (101, 102);", "play_ds": "bank", "steps": [{ "say": "Ada's balance changes to 90. Look at the page: there are now **two** versions of Ada. The 100 one is ended by this update; the 90 one is new. Both are still stored.", "expect": "ok" }, { "say": "A transaction starts.", "expect": "ok" }, { "say": "Another update: a third Ada version (80), not committed yet. Another session still sees 90.", "expect": "ok" }, { "say": "Deleting Bo just stamps Bo's version with this transaction's id. The row is still on the page.", "expect": "ok" }, { "say": "Rollback. PostgreSQL doesn't copy anything back: the transaction is marked rolled back, so the 80 version and Bo's deletion simply stop counting.", "expect": "ok" }, { "say": "VACUUM frees the slots of versions nobody can see any more: Ada's 100 (replaced) and the rolled-back 80.", "expect": "ok" }, { "say": "Ada 90, Bo 50, exactly what the committed history says.", "expect": "ok" }], "quiz": [{ "q": "What does an UPDATE do to the old version of a row in PostgreSQL?", "opts": ["Overwrites it in place", "Stamps it as ended (xmax) and leaves it for VACUUM", "Moves it to a log table"], "a": 1, "why": "MVCC keeps the old version so existing snapshots can still read it. VACUUM frees it once no one can." }, { "q": "Ada's row is at ctid (0,1). After `UPDATE accounts SET balance = 90 WHERE id = 1`, where is her row?", "opts": ["Still at (0,1), changed in place", "At (0,3): a new version; the old one waits for VACUUM", "Nowhere until COMMIT"], "a": 1, "why": "An UPDATE writes a whole new row version, here in the next free slot (0,3), and marks the old one as ended. Readers that started earlier can still see the old version.", "run": "UPDATE accounts SET balance = 90 WHERE id = 1;\nSELECT ctid FROM accounts WHERE id = 1;\n", "rows": [["(0,3)"]] }] }, "write-ahead-logging": { "id": "write-ahead-logging", "title": "Write-ahead log: write it down first", "sim": "versions", "keywords": ["wal", "write-ahead log", "write ahead logging", "lsn", "durability", "crash recovery"], "setup": "CREATE TABLE readings (\n  id      integer PRIMARY KEY,\n  sensor  text NOT NULL,\n  value   integer NOT NULL\n);\nINSERT INTO readings SELECT g, 'sensor-' || (g % 3), g * 7 % 50 FROM generate_series(1, 6) g;\n", "sql": "SELECT * FROM readings WHERE value > 20;\nINSERT INTO readings VALUES (7, 'sensor-1', 33);\nUPDATE readings SET value = value + 1;\nDELETE FROM readings WHERE id = 7;\n", "what": "Before PostgreSQL changes a table page, it appends a record of the change to the **write-ahead log** (WAL). A commit is durable once its WAL records are on disk; the table pages can be written later. After a crash, PostgreSQL replays the WAL to rebuild any page changes that were lost.", "need": "Writing every touched table page to disk at every commit would be slow and scattered. Appending to one log is fast, and it's all that's needed to recover. The same log feeds replicas and point-in-time backups.", "analogy": "A shop keeping a till roll. Every sale is printed on the roll first; restocking the shelves can wait. If the shop floods, the roll tells you exactly what was sold.", "how": ["Each change makes WAL records: which page, what changed.", "Each record has a position, the **LSN** (log sequence number).", "COMMIT waits until the WAL up to its records is flushed to disk.", "A crash restarts from the last checkpoint and replays the WAL forward."], "takeaways": ["Log first, pages later: that's the 'write-ahead'.", "Reads write no WAL; every change does.", "Bigger changes write more WAL.", "Replication and backups are built on the same WAL."], "mistake": "Turning off `fsync` or `synchronous_commit` for speed without understanding it: the last commits can vanish after a crash.", "play": "SELECT pg_current_wal_lsn();\nUPDATE accounts SET balance = balance WHERE account_id < 110;\nSELECT pg_current_wal_lsn();", "play_ds": "bank", "steps": [{ "say": "A plain read. Watch the WAL figure at the top: reading writes **nothing** to the log.", "expect": "ok" }, { "say": "One new row: PostgreSQL logs the insert (and its index entry) before touching the page. The bytes written are measured from the real WAL position before and after.", "expect": "ok" }, { "say": "Updating all 7 rows writes 7 new versions, so far more WAL than the single insert.", "expect": "ok" }, { "say": "A delete is logged too, even though it only stamps xmax. Every change is in the log, in order: that's what makes replay after a crash possible.", "expect": "ok" }], "quiz": [{ "q": "When is a COMMIT safe from a crash in PostgreSQL?", "opts": ["When the table pages are on disk", "When its WAL records are flushed to disk", "When VACUUM has run"], "a": 1, "why": "PostgreSQL can rebuild any page change from the WAL, so a flushed log is enough for durability." }, { "q": "Why is writing the WAL at commit faster than writing every changed table page?", "opts": ["The WAL only lives in memory", "It is one sequential append instead of many scattered page writes", "It skips the disk flush"], "a": 1, "why": "The WAL is appended to the end of one file, which disks do quickly. Changed table pages are written later, in the background; after a crash the WAL replays them." }] }, "connection-pooling": { "id": "connection-pooling", "title": "Connection pooling: reuse, don't reconnect", "sim": "pool", "engine": "model", "keywords": ["connection pool", "pgbouncer", "max_connections", "too many clients"], "setup": "CREATE TABLE products (id integer PRIMARY KEY, name text NOT NULL, price integer NOT NULL);\nINSERT INTO products VALUES (1, 'kettle', 30), (2, 'toaster', 45), (3, 'lamp', 22);\n", "sql": "SELECT name, price FROM products WHERE id = 2", "pool": { "clients": 8, "max": 5, "size": 3, "open": 3, "run": 1 }, "what": "Opening a PostgreSQL connection means starting a new server process, checking the password and setting up memory. A **pool** opens a few connections once and lends them to requests one after another.", "need": "A web app may serve hundreds of requests a second, each needing the database for a moment. Connecting for each is slow, and PostgreSQL refuses new connections past `max_connections`.", "analogy": "A taxi rank. Instead of buying a car for every trip, travellers queue briefly and share the cars waiting there.", "how": ["Without a pool: each request connects, runs its query, disconnects.", "Past the server's limit, new connections are refused.", "With a pool: a few connections stay open.", "Requests borrow one, run, and hand it back; extra requests queue for a moment."], "takeaways": ["Connecting costs far more than a small query.", "A pool caps how many connections the server must handle.", "Pools live in the app (a driver pool) or in front of the server (PgBouncer).", "Pool size: enough to keep the server busy, not hundreds."], "mistake": "Setting the pool to hundreds of connections 'to be safe'. The server then juggles hundreds of processes and gets slower, not faster.", "play": "SELECT count(*) AS my_connections FROM pg_stat_activity;\nSHOW max_connections;", "play_ds": "shop", "quiz": [{ "q": "A pool of 3 connections serves 8 requests. What happens to requests 4 to 8?", "opts": ["They are refused", "They wait briefly for a free connection", "They open their own connections"], "a": 1, "why": "A pool queues requests until a connection is handed back. Nobody pays the cost of connecting." }, { "q": "Why is opening a fresh PostgreSQL connection for every request slow?", "opts": ["Each one starts a server process and authenticates", "Connections share one CPU core", "Every query has to be recompiled"], "a": 0, "why": "A new connection means a network handshake, authentication and a new backend process. A pool pays that once and hands the same connections out again and again." }] }, "read-replicas": { "id": "read-replicas", "title": "Read replicas: spread the reads", "sim": "nodes", "engine": "model", "nodes": ["primary", "replica1", "replica2"], "keywords": ["read replica", "replica lag", "stale read", "read scaling"], "setup": "CREATE TABLE posts (id integer PRIMARY KEY, author text NOT NULL, likes integer NOT NULL);\nINSERT INTO posts VALUES (1, 'Ines', 4), (2, 'Ravi', 9);\n", "sql": "replica1: SELECT * FROM posts;\nreplica2: SELECT * FROM posts WHERE id = 2;\nprimary: UPDATE posts SET likes = likes + 1 WHERE id = 1;\nreplica1: SELECT likes FROM posts WHERE id = 1;\nreplica1: APPLY;\nreplica1: SELECT likes FROM posts WHERE id = 1;\nreplica2: UPDATE posts SET likes = 0;\n", "what": "A **read replica** is a copy of the database that follows the primary's changes and answers read-only queries. Apps send writes to the primary and spread reads across replicas.", "need": "Most apps read far more than they write. Replicas add read capacity without touching the primary, but a replica can lag a little behind.", "analogy": "A newspaper printed in several cities from the same master copy. Readers in each city get a nearby copy, but a late correction reaches some presses after others.", "how": ["Writes go to the primary only.", "The primary's changes flow to each replica through the log.", "Reads can go to any replica.", "A read right after a write may hit a replica that hasn't applied it yet: a stale read."], "takeaways": ["Replicas scale reads, not writes.", "Replicas are read-only.", "Expect a small lag; read from the primary when you must see your own write.", "Lag grows when a replica falls behind on applying changes."], "mistake": "Writing a comment on the primary and immediately loading the page from a replica. The user doesn't see their own comment and posts it again.", "play": "SELECT pg_is_in_recovery() AS is_replica;", "play_ds": "shop", "steps": [{ "say": "Reads go to the replicas, which hold full copies of the table.", "expect": "ok" }, { "say": "Another read, on the second replica. The primary did no work for either.", "expect": "ok" }, { "say": "A like on post 1 is a write, so it goes to the **primary**. It commits there and joins the change log.", "expect": "ok" }, { "say": "Reading post 1 from replica1 straight away: still **4**. The replica hasn't applied the change yet: a stale read.", "expect": "ok" }, { "say": "replica1 applies the change from the log.", "expect": "ok" }, { "say": "Now replica1 says 5, like the primary. replica2 is still one change behind.", "expect": "ok" }, { "say": "Writing on a replica is refused: replicas are read-only.", "expect": "error" }], "quiz": [{ "q": "A user updates their profile, then the page reloads from a replica and shows the old name. Why?", "opts": ["The write failed", "The replica hadn't applied the change yet", "Replicas ignore updates"], "a": 1, "why": "Replication is usually asynchronous, so a replica can be a moment behind the primary." }, { "q": "Which read is safe to send to a replica?", "opts": ["A user loading the page they just edited", "A public list where a second of delay is fine", "A balance check right before a payment"], "a": 1, "why": "Replicas can be slightly behind. That's fine for data where a moment's delay doesn't matter, but reads that must see the latest write go to the primary." }] }, "replication": { "id": "replication", "title": "Replication: shipping the log", "mistake": "Treating replication lag as zero. Under load an async replica can fall seconds or minutes behind; monitor the lag, because a failover loses whatever it hadn't applied.", "sim": "nodes", "engine": "model", "nodes": ["primary", "replica"], "keywords": ["replication", "streaming replication", "wal shipping", "synchronous", "asynchronous", "lag"], "setup": "CREATE TABLE orders (id integer PRIMARY KEY, item text NOT NULL, status text NOT NULL);\nINSERT INTO orders VALUES (1, 'lamp', 'paid'), (2, 'desk', 'paid');\n", "sql": "primary: UPDATE orders SET status = 'shipped' WHERE id = 1;\nprimary: INSERT INTO orders VALUES (3, 'chair', 'paid');\nreplica: SELECT * FROM orders;\nreplica: APPLY;\nreplica: SELECT * FROM orders;\n", "what": "Replication keeps another server in step with the primary by sending it the primary's **write-ahead log**. The replica replays the log records in order, so its tables end up identical.", "need": "A second up-to-date copy protects against losing a machine, and serves reads. It's built on the WAL the primary writes anyway.", "analogy": "A secretary copying the minutes of a meeting line by line into a second book in another building, in the same order they were written.", "how": ["The primary writes WAL for every change.", "It streams those records to the replica.", "The replica applies them in order.", "**Asynchronous**: the primary commits without waiting (fast, may lag). **Synchronous**: commit waits for the replica to confirm (no loss, slower)."], "takeaways": ["Replication ships changes, not whole tables.", "Order matters: records are applied exactly in log order.", "Async can lose the last commits if the primary dies.", "Sync trades commit speed for safety."], "play": "SELECT pg_current_wal_lsn() AS primary_position;", "play_ds": "shop", "steps": [{ "say": "The primary ships order 1. The change is committed and added to the log as #1.", "expect": "ok" }, { "say": "A new order: change #2 in the log.", "expect": "ok" }, { "say": "The replica answers from its copy, which hasn't applied either change: 2 changes behind.", "expect": "ok" }, { "say": "The replica applies #1 and #2, in order.", "expect": "ok" }, { "say": "Its copy now matches the primary row for row.", "expect": "ok" }], "quiz": [{ "q": "With asynchronous replication, the primary crashes right after a commit. What can happen?", "opts": ["Nothing is ever lost", "That last commit may be missing on the replica", "The replica crashes too"], "a": 1, "why": "Async means the primary didn't wait for the replica, so the newest changes may not have arrived." }, { "q": "What does the primary stream to a replica?", "opts": ["Its write-ahead log (WAL) records", "Copies of every changed table file", "The SQL statements users typed"], "a": 0, "why": "The replica replays the same WAL records the primary wrote for crash safety, so it ends up byte-for-byte the same, change by change." }] }, "partitioning": { "id": "partitioning", "title": "Partitioning: one table, many pieces", "sim": "plans", "keywords": ["partitioning", "partition pruning", "range partition", "partition by"], "setup": "CREATE TABLE events (id integer, day date NOT NULL, kind text NOT NULL);\nINSERT INTO events SELECT g, date '2026-01-01' + (g % 360), (ARRAY['view','click','buy'])[1 + g % 3] FROM generate_series(1, 7200) g;\nCREATE TABLE events_p (id integer, day date NOT NULL, kind text NOT NULL) PARTITION BY RANGE (day);\nCREATE TABLE events_q1 PARTITION OF events_p FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');\nCREATE TABLE events_q2 PARTITION OF events_p FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');\nCREATE TABLE events_q3 PARTITION OF events_p FOR VALUES FROM ('2026-07-01') TO ('2026-10-01');\nCREATE TABLE events_q4 PARTITION OF events_p FOR VALUES FROM ('2026-10-01') TO ('2027-01-01');\nINSERT INTO events_p SELECT * FROM events;\n", "sql": "SELECT count(*) FROM events WHERE day BETWEEN '2026-05-01' AND '2026-05-07'", "what": "Partitioning splits one big table into smaller tables (**partitions**), each holding a range of values, such as one quarter of dates. Queries still use the parent table's name; PostgreSQL skips partitions that can't contain matching rows (**partition pruning**).", "need": "Time-based data grows forever. Partitioning lets a query for last week read one small piece, and lets you drop a whole old quarter instantly instead of deleting millions of rows.", "analogy": "Filing receipts in one folder per quarter. To find a May receipt you open only the April–June folder.", "how": ["`PARTITION BY RANGE (day)` on the parent table.", "One partition per range: `FOR VALUES FROM … TO …`.", "Inserts are routed to the right partition automatically.", "A WHERE on `day` lets the planner prune the others."], "takeaways": ["Same table name for queries, many tables underneath.", "Pruning only works when the WHERE uses the partition key.", "Dropping a partition is instant archiving.", "Too many tiny partitions makes planning slower."], "mistake": "Partitioning by a column your queries never filter on. Every query then reads every partition.", "play": "CREATE TABLE IF NOT EXISTS visits (day date NOT NULL, page text NOT NULL) PARTITION BY RANGE (day);\nCREATE TABLE IF NOT EXISTS visits_h1 PARTITION OF visits FOR VALUES FROM ('2026-01-01') TO ('2026-07-01');\nCREATE TABLE IF NOT EXISTS visits_h2 PARTITION OF visits FOR VALUES FROM ('2026-07-01') TO ('2027-01-01');\nINSERT INTO visits VALUES ('2026-02-10', 'home'), ('2026-09-03', 'cart');\nSELECT tableoid::regclass AS partition, * FROM visits;\nEXPLAIN SELECT * FROM visits WHERE day = '2026-09-03';", "play_ds": "shop", "variants": [{ "label": "one big table", "say": "On the plain table, PostgreSQL reads every page of all 7,200 events to find one week." }, { "label": "partitioned by quarter", "sql": "SELECT count(*) FROM events_p WHERE day BETWEEN '2026-05-01' AND '2026-05-07'", "say": "On the partitioned table, the plan touches only **events_q2**. The other three quarters are pruned before execution." }], "say": { "done": "Same count from both. The partitioned table reads about a quarter of the pages, because three partitions are never opened." }, "quiz": [{ "q": "A table is partitioned by `day`. Which query benefits from pruning?", "opts": ["WHERE kind = 'buy'", "WHERE day >= '2026-12-01'", "ORDER BY id"], "a": 1, "why": "Pruning works on the partition key. Only a condition on `day` tells PostgreSQL which partitions to skip." }, { "q": "`events_p` is split by quarter. Which partitions does `WHERE day >= '2026-12-01'` read?", "opts": ["All four", "Only events_q4", "events_q3 and events_q4"], "a": 1, "why": "The planner compares the filter with each partition's range and prunes the three that can't match, so only the Q4 piece is scanned.", "run": "EXPLAIN (COSTS OFF) SELECT count(*) FROM events_p WHERE day >= '2026-12-01';\n", "rows": [["Aggregate"], ["  ->  Seq Scan on events_q4 events_p"], ["        Filter: (day >= '2026-12-01'::date)"]] }] }, "sharding": { "id": "sharding", "title": "Sharding: rows spread across servers", "sim": "nodes", "engine": "model", "nodes": ["shard0", "shard1", "shard2"], "shard": { "table": "users", "key": "user_id" }, "keywords": ["sharding", "shard key", "horizontal scaling", "scatter gather", "router"], "setup": "CREATE TABLE users (user_id integer PRIMARY KEY, name text NOT NULL, country text NOT NULL);\nINSERT INTO users SELECT g, (ARRAY['Ana','Ben','Cy','Dee','Eli','Fay','Gus','Hal','Ivy'])[g], (ARRAY['IN','US','DE'])[1 + g % 3] FROM generate_series(1, 9) g;\n", "sql": "router: SELECT * FROM users WHERE user_id = 7;\nrouter: INSERT INTO users (user_id, name, country) VALUES (10, 'Mina', 'IN');\nrouter: SELECT name FROM users WHERE country = 'IN';\nrouter: SELECT count(*) FROM users;\n", "what": "Sharding splits a table's rows across several servers. A **shard key** (here `user_id`) decides where each row lives, usually by hashing it. A router sends each query to the right shard, or to all of them when the query has no key.", "need": "When one server can't hold the data or take the writes, more servers can, as long as most queries name the shard key.", "analogy": "A library split across three buildings by the first letter of the author. Looking up one author? One building. 'Every book about cats'? You must visit all three.", "how": ["Pick a shard key that most queries use.", "Each row goes to `hash(key) % number_of_shards`.", "A query with the key goes to one shard.", "A query without it goes to every shard, and the answers must be combined."], "takeaways": ["Queries by shard key are cheap: one shard.", "Queries without it fan out to all shards.", "Aggregates must be combined by the router, not just stuck together.", "Changing the number of shards means moving rows."], "mistake": "Sharding by a key your main queries don't use, so nearly every query fans out to every shard.", "play": "SELECT customer_id, abs(hashtext(customer_id::text)) % 3 AS shard\nFROM customers ORDER BY customer_id;", "play_ds": "shop", "steps": [{ "say": "`user_id = 7` names the shard key. The router hashes 7 and sends the query to one shard only.", "expect": "ok" }, { "say": "A new user is written to the shard its id hashes to.", "expect": "ok" }, { "say": "No `user_id` in this query, so it must ask **every** shard. Here the rows they return can simply be put together.", "expect": "ok" }, { "say": "A count also fans out, but each shard counts only its own rows. The router has to **add** the three counts; listing them side by side would be wrong.", "expect": "ok" }], "quiz": [{ "q": "Users are sharded by user_id. Which query touches only one shard?", "opts": ["SELECT * FROM users WHERE country = 'DE'", "SELECT * FROM users WHERE user_id = 42", "SELECT count(*) FROM users"], "a": 1, "why": "Only the query that names the shard key can be routed to a single shard." }, { "q": "Rows go to shard `user_id % 3`. Which change is hardest later?", "opts": ["Adding a fourth shard, since most rows must move", "Adding a new user", "Reading one user by id"], "a": 0, "why": "Switching to `% 4` changes the shard for about three quarters of the users, so their rows must be copied across servers. That's why systems use many small virtual shards or consistent hashing." }] }, "failover": { "id": "failover", "title": "Failover: a replica takes over", "sim": "nodes", "engine": "model", "nodes": ["primary", "replica"], "keywords": ["failover", "promote", "high availability", "data loss", "rpo"], "setup": "CREATE TABLE orders (id integer PRIMARY KEY, item text NOT NULL, status text NOT NULL);\nINSERT INTO orders VALUES (1, 'lamp', 'paid'), (2, 'desk', 'paid');\n", "sql": "primary: INSERT INTO orders VALUES (3, 'chair', 'paid');\nreplica: APPLY;\nprimary: INSERT INTO orders VALUES (4, 'rug', 'paid');\nprimary: CRASH;\nprimary: SELECT * FROM orders;\nreplica: PROMOTE;\nreplica: INSERT INTO orders VALUES (5, 'shelf', 'paid');\nreplica: SELECT * FROM orders;\n", "what": "**Failover** is switching to a replica when the primary fails. The replica is **promoted**: it stops following and starts taking writes. With asynchronous replication, changes it hadn't received yet are lost.", "need": "Hardware fails. A database that has to stay up needs a ready copy and a plan for switching to it.", "analogy": "A co-pilot taking the controls. They can fly the plane, but they only know what they'd been told before the pilot passed out.", "how": ["The primary stops answering.", "Something (a person or a tool) decides it's really down.", "The most up-to-date replica is promoted.", "Apps reconnect to the new primary. Anything it hadn't applied is gone."], "takeaways": ["Failover keeps the service running.", "Async replication: the last few commits can be lost.", "Synchronous replication avoids that loss, at a speed cost.", "Never let two servers both act as primary."], "mistake": "Letting the old primary come back and accept writes after failover. Now two servers disagree: a 'split brain'.", "play": "SELECT pg_is_in_recovery() AS still_a_replica;", "play_ds": "shop", "steps": [{ "say": "Order 3 is committed on the primary: log change #1.", "expect": "ok" }, { "say": "The replica applies it. It's fully caught up.", "expect": "ok" }, { "say": "Order 4 is committed on the primary as change #2. The replica hasn't received it yet.", "expect": "ok" }, { "say": "The primary crashes.", "expect": "ok" }, { "say": "Apps can't reach it any more.", "expect": "error" }, { "say": "The replica is promoted. It never applied change #2, so **order 4 is lost**, even though the customer was told it was saved.", "expect": "ok" }, { "say": "The new primary takes writes.", "expect": "ok" }, { "say": "Orders 1, 2, 3 and 5. With synchronous replication, the primary would not have confirmed order 4 before the replica had it.", "expect": "ok" }], "quiz": [{ "q": "After a failover with async replication, what may be missing?", "opts": ["The newest commits the replica hadn't applied", "The whole database", "Only indexes"], "a": 0, "why": "The promoted replica has everything it applied before the crash, and nothing after." }, { "q": "How do you stop the old primary from taking writes after a failover?", "opts": ["Fence it: shut it down or block its writes before promoting the replica", "Wait for it to notice on its own", "Nothing; two primaries are fine"], "a": 0, "why": "If the old primary comes back and accepts writes, two servers diverge (split brain). Fencing makes sure only the promoted replica can write." }] }, "backup-recovery": { "id": "backup-recovery", "title": "Backup and point-in-time recovery", "sim": "nodes", "engine": "model", "nodes": ["primary"], "keywords": ["backup", "restore", "point in time recovery", "pitr", "base backup", "wal archive"], "setup": "CREATE TABLE orders (id integer PRIMARY KEY, item text NOT NULL, status text NOT NULL);\nINSERT INTO orders VALUES (1, 'lamp', 'paid'), (2, 'desk', 'paid');\n", "sql": "backup: TAKE;\nprimary: INSERT INTO orders VALUES (3, 'chair', 'paid');\nprimary: UPDATE orders SET status = 'shipped' WHERE id = 1;\nprimary: DELETE FROM orders;\nprimary: RESTORE UNTIL 2;\nprimary: SELECT * FROM orders;\n", "what": "A **base backup** is a full copy of the database at one moment. Keep the WAL written after it, and you can rebuild the database to **any later moment** by replaying the log up to just before a mistake: point-in-time recovery.", "need": "Replicas copy mistakes instantly: a `DELETE` without a WHERE reaches every replica in a second. Only a backup plus the log lets you go back to before it happened.", "analogy": "A photo of a Lego model plus the list of every change made since. To undo a bad change, rebuild from the photo and follow the list until the step before the mistake.", "how": ["Take a base backup regularly.", "Archive the WAL continuously.", "To recover: restore the backup.", "Replay WAL up to a chosen point, then stop."], "takeaways": ["Replicas are not backups: they copy mistakes too.", "Backup + WAL = recover to any moment.", "Test restores, or you don't really have backups.", "The older the backup, the more log to replay."], "mistake": "Keeping backups but never testing a restore. The day you need it is the day you find out it doesn't work.", "play": "SELECT pg_current_wal_lsn() AS position_to_note;", "play_ds": "shop", "steps": [{ "say": "A full backup is taken with orders 1 and 2. The log starts empty after it.", "expect": "ok" }, { "say": "Order 3 arrives: log change #1.", "expect": "ok" }, { "say": "Order 1 ships: change #2.", "expect": "ok" }, { "say": "Someone runs `DELETE FROM orders` with no WHERE. Every order is gone, and that's change #3.", "expect": "ok" }, { "say": "Recovery: rebuild from the backup, replay changes #1 and #2, and **stop before #3**.", "expect": "ok" }, { "say": "All three orders are back, with order 1 shipped. The database is exactly as it was a moment before the mistake.", "expect": "ok" }], "quiz": [{ "q": "Why isn't a replica enough to recover from an accidental DELETE?", "opts": ["Replicas are too slow", "The replica applies the same DELETE moments later", "Replicas can't be read"], "a": 1, "why": "Replication copies every change, mistakes included. Point-in-time recovery from a backup and the log can stop before the mistake." }, { "q": "Point-in-time recovery restores a base backup, then does what?", "opts": ["Replays the archived WAL up to the moment you choose", "Copies the data from a replica", "Re-runs the application’s requests"], "a": 0, "why": "The base backup is a snapshot; the archived WAL holds every change since. Replaying it up to just before the bad DELETE brings the data back to that moment." }] }, "migrations": { "id": "migrations", "title": "Migrations: changing a live schema safely", "sim": "versions", "keywords": ["migration", "schema change", "alter table", "transactional ddl", "backfill"], "setup": "CREATE TABLE users (\n  id    integer PRIMARY KEY,\n  name  text NOT NULL\n);\nINSERT INTO users VALUES (1, 'Ines'), (2, 'Ravi');\n", "sql": "BEGIN;\nALTER TABLE users ADD COLUMN email text NOT NULL;\nROLLBACK;\nBEGIN;\nALTER TABLE users ADD COLUMN email text;\nUPDATE users SET email = lower(name) || '@mail.test';\nALTER TABLE users ALTER COLUMN email SET NOT NULL;\nCOMMIT;\n", "what": "A migration is a scripted change to the schema: add a column, split a table, add an index. In PostgreSQL, most schema changes (DDL) are **transactional**: put them in a transaction and a failed migration rolls back completely.", "need": "Apps evolve, and their tables have to follow while real data is in them. A half-applied migration is worse than none.", "analogy": "Renovating a shop while it's open: you put up the new shelf, move the stock onto it, and only then take down the sign pointing to the old one.", "how": ["Wrap the migration in BEGIN … COMMIT.", "Add new columns as nullable first.", "Backfill the values.", "Then add the constraint (NOT NULL, foreign key) once the data obeys it."], "takeaways": ["DDL in PostgreSQL can be rolled back.", "Expand first (add), migrate data, then contract (constrain, drop).", "Adding a nullable column doesn't rewrite existing rows.", "Keep each migration in version control, run once, in order."], "mistake": "Adding a NOT NULL column with no default to a table that has rows. It fails, because the existing rows would have no value.", "play": "BEGIN;\nALTER TABLE customers ADD COLUMN nickname text;\nSELECT customer_id, nickname FROM customers LIMIT 3;\nROLLBACK;", "play_ds": "shop", "steps": [{ "say": "Migration attempt 1 starts in a transaction.", "expect": "ok" }, { "say": "A required `email` column can't be added: Ines and Ravi would have no email. PostgreSQL refuses.", "expect": "error" }, { "say": "Rollback. Because DDL is transactional, the table is exactly as before: no half-added column.", "expect": "ok" }, { "say": "Attempt 2, the safe pattern.", "expect": "ok" }, { "say": "Add `email` as **nullable**. Look at the versions: the stored rows aren't rewritten; PostgreSQL reads the missing column as NULL.", "expect": "ok" }, { "say": "Backfill: every user gets an email. These are new row versions, like any update.", "expect": "ok" }, { "say": "Now that every row has one, `NOT NULL` can be added. PostgreSQL checks every row before accepting it.", "expect": "ok" }, { "say": "Commit. The column, the data and the rule all appear together.", "expect": "ok" }], "quiz": [{ "q": "Why add a new required column as nullable first?", "opts": ["Nullable columns are faster", "Existing rows have no value yet; backfill, then add NOT NULL", "NOT NULL can't be added later"], "a": 1, "why": "Existing rows would break the rule at once. Add it nullable, fill it, then enforce it." }, { "q": "`ALTER TABLE users ADD COLUMN plan text NOT NULL DEFAULT 'free'` on a table with rows. What happens?", "opts": ["It fails like the email column did", "It works, and existing rows get ’free’", "It works, but existing rows get NULL"], "a": 1, "why": "With a default, every existing row has a value, so NOT NULL is satisfied at once. Without a default the same command fails, because the old rows would be NULL.", "run": "ALTER TABLE users ADD COLUMN plan text NOT NULL DEFAULT 'free';\nSELECT plan FROM users ORDER BY id;\n", "rows": [["free"], ["free"]] }] } };
var SQL_PROBLEMS = [{ "id": "e01-pune-customers", "level": "easy", "title": "Customers in Pune", "dataset": "shop", "tables": ["customers"], "topics": ["select", "where"], "prompt": "The shop is planning a pop-up stall in Pune. List the full name and email of every customer whose city is Pune.", "solution": "SELECT full_name, email\nFROM customers\nWHERE city = 'Pune';\n", "hints": ["Filter rows with `WHERE`.", "Text values go in single quotes: `'Pune'`."], "explain": "`WHERE city = 'Pune'` keeps only the rows whose city is exactly Pune. The SELECT list picks the two columns asked for." }, { "id": "e02-out-of-stock", "level": "easy", "title": "Empty shelves", "dataset": "shop", "tables": ["products"], "topics": ["where", "order-by"], "prompt": "Find every product that has no stock left (stock is 0). Show the product id and name, ordered by product id.", "ordered": true, "solution": "SELECT product_id, name\nFROM products\nWHERE stock = 0\nORDER BY product_id;\n", "hints": ["Compare `stock` with 0.", "Finish with `ORDER BY product_id`."], "explain": "A plain comparison in WHERE, then ORDER BY so the rows come back in a fixed order." }, { "id": "e03-five-priciest", "level": "easy", "title": "The five most expensive products", "dataset": "shop", "tables": ["products"], "topics": ["order-by", "limit-offset"], "prompt": "Show the name and price of the five most expensive products, most expensive first. If two products cost the same, list them by name.", "ordered": true, "solution": "SELECT name, price\nFROM products\nORDER BY price DESC, name\nLIMIT 5;\n", "hints": ["Sort with `ORDER BY price DESC`.", "`LIMIT 5` keeps the first five rows after sorting."], "explain": "Sort first, then cut: `ORDER BY price DESC, name` decides the order (name breaks ties), and `LIMIT 5` keeps the top five." }, { "id": "e04-no-city", "level": "easy", "title": "Customers with no city", "dataset": "shop", "tables": ["customers"], "topics": ["null-handling", "where"], "prompt": "Some customers never told us their city. List the customer id and full name of those customers.", "solution": "SELECT customer_id, full_name\nFROM customers\nWHERE city IS NULL;\n", "hints": ["A missing value is NULL.", "`city = NULL` never matches anything. Use `IS NULL`."], "explain": "NULL means 'unknown', so `= NULL` is never true. `IS NULL` is the test for a missing value." }, { "id": "e05-distinct-cities", "level": "easy", "title": "Cities we ship to", "dataset": "shop", "tables": ["customers"], "topics": ["distinct", "order-by"], "prompt": "List each city that at least one customer lives in, once each, in alphabetical order. Leave out customers with no city.", "ordered": true, "solution": "SELECT DISTINCT city\nFROM customers\nWHERE city IS NOT NULL\nORDER BY city;\n", "hints": ["`DISTINCT` removes repeated rows.", "Filter out NULL cities with `IS NOT NULL`."], "explain": "`DISTINCT` keeps one copy of each city. The WHERE removes the customers with no city before that." }, { "id": "e06-count-orders-by-status", "level": "easy", "title": "Orders per status", "dataset": "shop", "tables": ["orders"], "topics": ["group-by", "aggregates"], "prompt": "How many orders are there in each status? Show the status and the number of orders.", "solution": "SELECT status, count(*) AS orders\nFROM orders\nGROUP BY status;\n", "hints": ["`GROUP BY status` makes one group per status.", "`count(*)` counts the rows in each group."], "explain": "GROUP BY collapses the orders into one row per status, and `count(*)` counts how many orders fell into each." }, { "id": "e07-joined-2024", "level": "easy", "title": "Who joined in 2024", "dataset": "shop", "tables": ["customers"], "topics": ["where", "data-types"], "prompt": "List the full name and join date of every customer who joined during 2024, earliest first.", "ordered": true, "solution": "SELECT full_name, joined_on\nFROM customers\nWHERE joined_on >= '2024-01-01' AND joined_on < '2025-01-01'\nORDER BY joined_on;\n", "hints": ["Dates compare like numbers: earlier is smaller.", "A year is everything from 1 January up to, but not including, the next 1 January."], "explain": "A half-open range (`>= start` and `< next start`) catches every date in 2024 and nothing else, whatever the column's type." }, { "id": "e08-product-categories", "level": "easy", "title": "Products and their category", "dataset": "shop", "tables": ["products", "categories"], "topics": ["inner-join"], "prompt": "List every product's name next to the name of its category. Call the columns `product` and `category`.", "solution": "SELECT p.name AS product, c.name AS category\nFROM products p\nJOIN categories c ON c.category_id = p.category_id;\n", "hints": ["Each product row has a `category_id`.", "Join `categories` on that id."], "explain": "The join matches each product to the category row with the same `category_id`, so both names sit on one row." }, { "id": "e09-big-transfers", "level": "easy", "title": "Large transfers", "dataset": "bank", "tables": ["transfers"], "topics": ["where", "order-by"], "prompt": "Find all transfers of more than 800. Show the transfer id and amount, largest first; for equal amounts, lower transfer id first.", "ordered": true, "solution": "SELECT transfer_id, amount\nFROM transfers\nWHERE amount > 800\nORDER BY amount DESC, transfer_id;\n", "hints": ["`WHERE amount > 800`.", "Two sort keys: amount descending, then transfer_id."], "explain": "The filter keeps big transfers; the second sort key makes the order fixed when amounts tie." }, { "id": "e10-savings-accounts", "level": "easy", "title": "Open savings accounts", "dataset": "bank", "tables": ["accounts"], "topics": ["where", "null-handling"], "prompt": "List the account id and balance of every savings account that is still open (it has no closing date).", "solution": "SELECT account_id, balance\nFROM accounts\nWHERE kind = 'savings' AND closed_on IS NULL;\n", "hints": ["Two conditions joined with `AND`.", "An open account has `closed_on IS NULL`."], "explain": "Both tests must hold: the kind is savings, and there's no closing date." }, { "id": "e11-total-deposits", "level": "easy", "title": "Cash paid in", "dataset": "bank", "tables": ["transfers"], "topics": ["aggregates", "null-handling"], "prompt": "A cash deposit is a transfer with no `from_account`. What is the total amount of all cash deposits? Return one number.", "solution": "SELECT sum(amount) AS deposited\nFROM transfers\nWHERE from_account IS NULL;\n", "hints": ["Filter to rows where `from_account IS NULL`.", "`sum(amount)` adds them up."], "explain": "WHERE keeps only deposits, then `sum` adds their amounts into one row." }, { "id": "e12-clients-per-branch", "level": "easy", "title": "Clients per branch", "dataset": "bank", "tables": ["clients", "branches"], "topics": ["inner-join", "group-by"], "prompt": "For each branch, show the branch name and how many clients have it as their home branch.", "solution": "SELECT b.name, count(*) AS clients\nFROM clients c\nJOIN branches b ON b.branch_id = c.home_branch\nGROUP BY b.name;\n", "hints": ["Join clients to branches on `home_branch`.", "Group by the branch name and count."], "explain": "The join gives each client their branch's name; grouping by that name and counting gives clients per branch." }, { "id": "e13-rent-memos", "level": "easy", "title": "Rent payments", "dataset": "bank", "tables": ["transfers"], "topics": ["where", "aggregates"], "prompt": "How many transfers have the memo `rent`? Return one number.", "solution": "SELECT count(*) AS rent_payments\nFROM transfers\nWHERE memo = 'rent';\n", "hints": ["`count(*)` with a WHERE."], "explain": "Filter to the rent memos, then count the rows left." }, { "id": "e14-overdrawn", "level": "easy", "title": "Below zero", "dataset": "bank", "tables": ["accounts"], "topics": ["where"], "prompt": "List the account id, kind and balance of every account with a negative balance.", "solution": "SELECT account_id, kind, balance\nFROM accounts\nWHERE balance < 0;\n", "hints": ["`balance < 0`."], "explain": "A single comparison. Loans are stored as negative balances, so they show up here." }, { "id": "e15-engineers", "level": "easy", "title": "The Engineering department", "dataset": "staff", "tables": ["employees", "departments"], "topics": ["inner-join", "where"], "prompt": "List the full name and title of everyone in the department called Engineering.", "solution": "SELECT e.full_name, e.title\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nWHERE d.name = 'Engineering';\n", "hints": ["Employees store a `dept_id`, not the department's name.", "Join departments and filter on its name."], "explain": "Joining lets you filter employees by a column that lives in another table, the department's name." }, { "id": "e16-no-bonus", "level": "easy", "title": "No bonus", "dataset": "staff", "tables": ["employees"], "topics": ["null-handling"], "prompt": "How many employees have no bonus recorded? Return one number.", "solution": "SELECT count(*) AS without_bonus\nFROM employees\nWHERE bonus IS NULL;\n", "hints": ["No bonus recorded means `bonus` is NULL."], "explain": "`IS NULL` finds the missing bonuses; `count(*)` counts those rows. Note `count(bonus)` would count the opposite: only non-NULL values." }, { "id": "e17-average-salary", "level": "easy", "title": "Average salary per department", "dataset": "staff", "tables": ["employees"], "topics": ["group-by", "aggregates"], "prompt": "Show each `dept_id` and the average salary of the people in it, rounded to whole numbers. Leave out people with no department.", "solution": "SELECT dept_id, round(avg(salary)) AS avg_salary\nFROM employees\nWHERE dept_id IS NOT NULL\nGROUP BY dept_id;\n", "hints": ["`avg(salary)` per `GROUP BY dept_id`.", "`round(x)` rounds to a whole number."], "explain": "WHERE removes the people without a department before grouping; `round(avg(...))` gives one whole number per department." }, { "id": "e18-open-projects", "level": "easy", "title": "Projects still running", "dataset": "staff", "tables": ["projects"], "topics": ["null-handling", "order-by"], "prompt": "List the names of projects that have no end date yet, ordered by start date (earliest first).", "ordered": true, "solution": "SELECT name\nFROM projects\nWHERE ends_on IS NULL\nORDER BY starts_on, name;\n", "hints": ["No end date means `ends_on IS NULL`.", "You can sort by a column you don't select."], "explain": "ORDER BY can use any column of the table, even one that isn't in the SELECT list." }, { "id": "e19-hired-recently", "level": "easy", "title": "Newest hires", "dataset": "staff", "tables": ["employees"], "topics": ["order-by", "limit-offset"], "prompt": "Show the full name and hire date of the three most recently hired people, newest first. Break ties by name.", "ordered": true, "solution": "SELECT full_name, hired_on\nFROM employees\nORDER BY hired_on DESC, full_name\nLIMIT 3;\n", "hints": ["Newest first means `DESC`.", "`LIMIT 3`."], "explain": "Sort by hire date descending, then keep three rows." }, { "id": "e20-allergic", "level": "easy", "title": "Penicillin allergy", "dataset": "clinic", "tables": ["patients"], "topics": ["where", "data-types"], "prompt": "`allergies` is a list (an array of text). List the full name of every patient whose list includes `penicillin`.", "solution": "SELECT full_name\nFROM patients\nWHERE 'penicillin' = ANY (allergies);\n", "hints": ["`value = ANY (array)` is true when the array contains the value.", "You could also use `allergies @> '{penicillin}'`."], "explain": "`= ANY (array)` checks every element of the array. It's the array version of IN." }, { "id": "e21-no-shows", "level": "easy", "title": "Missed appointments", "dataset": "clinic", "tables": ["appointments"], "topics": ["where", "aggregates"], "prompt": "How many appointments have the status `no_show`? Return one number.", "solution": "SELECT count(*) AS no_shows\nFROM appointments\nWHERE status = 'no_show';\n", "hints": ["Filter by status, then count."], "explain": "WHERE then `count(*)`." }, { "id": "e22-doctor-specialties", "level": "easy", "title": "Specialties on offer", "dataset": "clinic", "tables": ["doctors"], "topics": ["distinct", "order-by"], "prompt": "List the clinic's specialties, once each, alphabetically.", "ordered": true, "solution": "SELECT DISTINCT specialty\nFROM doctors\nORDER BY specialty;\n", "hints": ["Two doctors can share a specialty: remove repeats with DISTINCT."], "explain": "`DISTINCT` gives one row per specialty; ORDER BY sorts them." }, { "id": "e23-long-visits", "level": "easy", "title": "Hour-long appointments", "dataset": "clinic", "tables": ["appointments", "patients"], "topics": ["inner-join", "where"], "prompt": "List the appointment id and patient's full name for every 60-minute appointment. Order by appointment id.", "ordered": true, "solution": "SELECT a.appt_id, p.full_name\nFROM appointments a\nJOIN patients p ON p.patient_id = a.patient_id\nWHERE a.minutes = 60\nORDER BY a.appt_id;\n", "hints": ["Join patients on `patient_id`.", "Filter `minutes = 60`."], "explain": "Join for the name, filter on the length, sort by id." }, { "id": "e24-low-stock-items", "level": "easy", "title": "Light items", "dataset": "warehouse", "tables": ["items"], "topics": ["where", "order-by"], "prompt": "List the SKU, name and weight of items that weigh less than 1 kg, lightest first. Break ties by SKU.", "ordered": true, "solution": "SELECT sku, name, weight_kg\nFROM items\nWHERE weight_kg < 1\nORDER BY weight_kg, sku;\n", "hints": ["`weight_kg < 1`.", "Sort by weight, then SKU."], "explain": "A comparison and a two-key sort." }, { "id": "e25-supplier-countries", "level": "easy", "title": "Suppliers by lead time", "dataset": "warehouse", "tables": ["suppliers"], "topics": ["select", "order-by"], "prompt": "Show each supplier's name, country and lead time in days, quickest supplier first. Break ties by name.", "ordered": true, "solution": "SELECT name, country, lead_days\nFROM suppliers\nORDER BY lead_days, name;\n", "hints": ["The quickest supplier has the smallest `lead_days`."], "explain": "Ascending sort on lead time puts the quickest first." }, { "id": "e26-received-count", "level": "easy", "title": "Deliveries received", "dataset": "warehouse", "tables": ["movements"], "topics": ["where", "aggregates"], "prompt": "How many units were received in total? Add up `change` over the movements whose reason is `received`. Return one number.", "solution": "SELECT sum(change) AS units_received\nFROM movements\nWHERE reason = 'received';\n", "hints": ["`sum(change)` with a WHERE on `reason`."], "explain": "Received movements have positive changes; adding them gives the units that came in." }, { "id": "e27-verified-users", "level": "easy", "title": "Verified accounts", "dataset": "social", "tables": ["users"], "topics": ["where", "order-by"], "prompt": "List the handle and display name of every verified user, ordered by handle.", "ordered": true, "solution": "SELECT handle, display_name\nFROM users\nWHERE verified\nORDER BY handle;\n", "hints": ["`verified` is a boolean: `WHERE verified` is enough."], "explain": "A boolean column can be the whole condition. `WHERE verified = true` works too." }, { "id": "e28-replies", "level": "easy", "title": "Replies", "dataset": "social", "tables": ["posts"], "topics": ["null-handling", "aggregates"], "prompt": "A reply is a post whose `reply_to` is set. How many posts are replies? Return one number.", "solution": "SELECT count(*) AS replies\nFROM posts\nWHERE reply_to IS NOT NULL;\n", "hints": ["Set means not NULL."], "explain": "`IS NOT NULL` keeps replies; `count(*)` counts them. `count(reply_to)` would give the same number, since it skips NULLs." }, { "id": "e29-posts-per-tag", "level": "easy", "title": "Posts per tag", "dataset": "social", "tables": ["tags"], "topics": ["group-by", "order-by"], "prompt": "Show each tag and how many posts carry it, most used first. Break ties alphabetically by tag.", "ordered": true, "solution": "SELECT tag, count(*) AS posts\nFROM tags\nGROUP BY tag\nORDER BY posts DESC, tag;\n", "hints": ["Group by tag and count.", "You can ORDER BY the alias of the count."], "explain": "GROUP BY then ORDER BY the count. ORDER BY may use a column alias from the SELECT list." }, { "id": "e30-handles-with-o", "level": "easy", "title": "Handles that start with a letter", "dataset": "social", "tables": ["users"], "topics": ["where"], "prompt": "Every handle starts with `@`. List the handles whose first letter after the `@` is `s` or `t`.", "solution": "SELECT handle\nFROM users\nWHERE handle LIKE '@s%' OR handle LIKE '@t%';\n", "hints": ["`LIKE` matches patterns: `%` stands for any text.", "Two patterns joined with OR."], "explain": "`'@s%'` means: starts with @s, then anything. The OR accepts either letter." }, { "id": "m01-never-ordered", "level": "medium", "title": "Customers who never wrote a review", "dataset": "shop", "tables": ["customers", "reviews"], "topics": ["left-join", "null-handling"], "prompt": "List the full name of every customer who has never written a review.", "solution": "SELECT c.full_name\nFROM customers c\nLEFT JOIN reviews r ON r.customer_id = c.customer_id\nWHERE r.review_id IS NULL;\n", "hints": ["A LEFT JOIN keeps customers even when no review matches.", "Where nothing matched, the review columns are NULL."], "explain": "LEFT JOIN keeps every customer; for customers with no reviews, `r.review_id` comes back NULL, and the WHERE keeps exactly those. `NOT EXISTS` works too." }, { "id": "m02-order-totals", "level": "medium", "title": "Order totals", "dataset": "shop", "tables": ["order_items"], "topics": ["group-by", "aggregates"], "prompt": "For each order, work out its total: the sum of quantity × unit price over its lines. Show the order id and the total, largest total first, then by order id.", "ordered": true, "solution": "SELECT order_id, sum(quantity * unit_price) AS total\nFROM order_items\nGROUP BY order_id\nORDER BY total DESC, order_id;\n", "hints": ["Multiply inside the sum: `sum(quantity * unit_price)`.", "Group by order_id."], "explain": "The expression is worked out per line, then summed per order." }, { "id": "m03-repeat-customers", "level": "medium", "title": "Regulars", "dataset": "shop", "tables": ["customers", "orders"], "topics": ["group-by", "having", "inner-join"], "prompt": "List the full name and number of delivered orders of every customer with at least 3 delivered orders. Most first, then by name.", "ordered": true, "solution": "SELECT c.full_name, count(*) AS orders\nFROM customers c\nJOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'delivered'\nGROUP BY c.customer_id, c.full_name\nHAVING count(*) >= 3\nORDER BY orders DESC, c.full_name;\n", "hints": ["WHERE keeps the delivered orders; GROUP BY counts them per customer.", "Filter the groups with HAVING, not WHERE."], "explain": "WHERE filters rows before grouping; HAVING filters the groups after counting. Grouping by the id as well as the name keeps two customers with the same name apart." }, { "id": "m04-best-rated", "level": "medium", "title": "Best-rated products", "dataset": "shop", "tables": ["products", "reviews"], "topics": ["aggregates", "having", "inner-join"], "prompt": "For products with at least 2 reviews, show the product name, the number of reviews and the average stars rounded to 2 decimals. Highest average first, then by name.", "ordered": true, "solution": "SELECT p.name, count(*) AS reviews, round(avg(r.stars), 2) AS avg_stars\nFROM products p\nJOIN reviews r ON r.product_id = p.product_id\nGROUP BY p.product_id, p.name\nHAVING count(*) >= 2\nORDER BY avg_stars DESC, p.name;\n", "hints": ["Join reviews to products, group per product.", "`round(avg(stars), 2)`; `HAVING count(*) >= 2`."], "explain": "Group per product, keep groups with enough reviews, and sort by the rounded average." }, { "id": "m05-category-revenue", "level": "medium", "title": "Revenue by category", "dataset": "shop", "tables": ["order_items", "products", "categories", "orders"], "topics": ["inner-join", "group-by"], "prompt": "Revenue counts only lines of orders that were `delivered`. For each category that earned anything, show the category name and its revenue (quantity × unit price), highest first, then by name.", "ordered": true, "solution": "SELECT c.name, sum(oi.quantity * oi.unit_price) AS revenue\nFROM order_items oi\nJOIN orders o ON o.order_id = oi.order_id\nJOIN products p ON p.product_id = oi.product_id\nJOIN categories c ON c.category_id = p.category_id\nWHERE o.status = 'delivered'\nGROUP BY c.name\nORDER BY revenue DESC, c.name;\n", "hints": ["Four tables: lines → orders (for status) and lines → products → categories.", "Filter on status before grouping."], "explain": "Each join adds one fact: the order's status, the line's product, the product's category. Then a normal GROUP BY." }, { "id": "m06-referrers", "level": "medium", "title": "Who referred whom", "dataset": "shop", "tables": ["customers"], "topics": ["self-join"], "prompt": "Some customers were referred by another customer (`referred_by`). List each referred customer's full name next to the full name of the customer who referred them. Call the columns `customer` and `referred_by`.", "solution": "SELECT c.full_name AS customer, r.full_name AS referred_by\nFROM customers c\nJOIN customers r ON r.customer_id = c.referred_by;\n", "hints": ["Join the customers table to itself.", "Give the two copies different aliases."], "explain": "A self-join: one copy plays the customer, the other the referrer, matched on `referred_by`." }, { "id": "m07-above-average-price", "level": "medium", "title": "Pricier than average", "dataset": "shop", "tables": ["products"], "topics": ["subqueries"], "prompt": "List the name and price of products that cost more than the average price of all products.", "solution": "SELECT name, price\nFROM products\nWHERE price > (SELECT avg(price) FROM products);\n", "hints": ["Work out the average in a subquery.", "A subquery that returns one value can be compared like a number."], "explain": "The inner query runs once and returns a single number, which the outer WHERE compares against." }, { "id": "m08-price-band", "level": "medium", "title": "Price bands", "dataset": "shop", "tables": ["products"], "topics": ["case", "group-by"], "prompt": "Put each product in a price band: `budget` under 15, `mid` from 15 up to (not including) 50, `premium` from 50. Show each band and how many products are in it.", "solution": "SELECT CASE WHEN price < 15 THEN 'budget'\n            WHEN price < 50 THEN 'mid'\n            ELSE 'premium' END AS band,\n       count(*) AS products\nFROM products\nGROUP BY band;\n", "hints": ["CASE WHEN … THEN … ELSE … END picks a label per row.", "You can GROUP BY the CASE expression (or its alias)."], "explain": "CASE tests the conditions in order and returns the first that matches. Grouping by it counts each band." }, { "id": "m09-monthly-orders", "level": "medium", "title": "Orders per month", "dataset": "shop", "tables": ["orders"], "topics": ["group-by", "data-types"], "prompt": "Count the orders placed in each month of 2025. Show the month as the first day of that month (a date) and the count, in date order.", "ordered": true, "solution": "SELECT date_trunc('month', ordered_at)::date AS month, count(*) AS orders\nFROM orders\nWHERE ordered_at >= '2025-01-01' AND ordered_at < '2026-01-01'\nGROUP BY month\nORDER BY month;\n", "hints": ["`date_trunc('month', ts)` rounds a timestamp down to the start of its month.", "Cast it with `::date`."], "explain": "`date_trunc` turns every timestamp in a month into the same value, so grouping by it groups by month." }, { "id": "m10-coupon-share", "level": "medium", "title": "Coupon use", "dataset": "shop", "tables": ["orders"], "topics": ["aggregates", "case"], "prompt": "What percentage of orders used a coupon? Return one number rounded to 1 decimal place.", "solution": "SELECT round(100.0 * count(coupon) / count(*), 1) AS pct_with_coupon\nFROM orders;\n", "hints": ["`count(coupon)` counts only non-NULL coupons.", "Multiply by 100.0 so the division isn't whole-number division."], "explain": "`count(column)` skips NULLs, `count(*)` doesn't. Using `100.0` makes the division decimal." }, { "id": "m11-top-product-per-category", "level": "medium", "title": "Most expensive in each category", "dataset": "shop", "tables": ["products", "categories"], "topics": ["window-functions", "rank-dense-rank"], "prompt": "For each category that has products, show the category name, the name and price of its most expensive product. If two products tie for top price in a category, show both.", "solution": "SELECT category, name, price\nFROM (\n  SELECT c.name AS category, p.name, p.price,\n         rank() OVER (PARTITION BY p.category_id ORDER BY p.price DESC) AS r\n  FROM products p\n  JOIN categories c ON c.category_id = p.category_id\n) ranked\nWHERE r = 1;\n", "hints": ["`rank() OVER (PARTITION BY category ORDER BY price DESC)` numbers products within each category.", "You can't filter on a window function in the same SELECT: wrap it in a subquery."], "explain": "The window function ranks inside each category; `rank` gives ties the same number, so both tied products get 1. The outer query keeps rank 1." }, { "id": "m12-account-totals", "level": "medium", "title": "Money per client", "dataset": "bank", "tables": ["clients", "accounts"], "topics": ["inner-join", "group-by"], "prompt": "For each client, show their full name and the total balance across their open accounts that are not loans. Leave out clients with no such account. Order by total, highest first, then by name.", "ordered": true, "solution": "SELECT c.full_name, sum(a.balance) AS total\nFROM clients c\nJOIN accounts a ON a.client_id = c.client_id\nWHERE a.kind <> 'loan' AND a.closed_on IS NULL\nGROUP BY c.client_id, c.full_name\nORDER BY total DESC, c.full_name;\n", "hints": ["Filter the accounts first: not a loan, not closed.", "Then group per client."], "explain": "The WHERE removes loans and closed accounts before summing." }, { "id": "m13-busiest-account", "level": "medium", "title": "Most active account", "dataset": "bank", "tables": ["transfers"], "topics": ["union", "group-by"], "prompt": "An account takes part in a transfer if it is either side of it. Which account takes part in the most transfers? Show the account id and the number. If several tie, show all of them.", "solution": "WITH sides AS (\n  SELECT from_account AS account_id FROM transfers WHERE from_account IS NOT NULL\n  UNION ALL\n  SELECT to_account FROM transfers WHERE to_account IS NOT NULL\n), counts AS (\n  SELECT account_id, count(*) AS n FROM sides GROUP BY account_id\n)\nSELECT account_id, n\nFROM counts\nWHERE n = (SELECT max(n) FROM counts);\n", "hints": ["Stack both sides into one column with UNION ALL.", "Count per account, then keep the rows equal to the maximum."], "explain": "UNION ALL (not UNION) keeps every appearance. Comparing to `max(n)` keeps ties, which `LIMIT 1` would drop." }, { "id": "m14-net-flow", "level": "medium", "title": "Net flow per account", "dataset": "bank", "tables": ["transfers"], "topics": ["case", "union", "group-by"], "prompt": "For every account that appears in any transfer, show the account id and its net flow: money received minus money sent. Order by account id.", "ordered": true, "solution": "SELECT account_id, sum(amount) AS net\nFROM (\n  SELECT to_account AS account_id, amount FROM transfers WHERE to_account IS NOT NULL\n  UNION ALL\n  SELECT from_account, -amount FROM transfers WHERE from_account IS NOT NULL\n) flows\nGROUP BY account_id\nORDER BY account_id;\n", "hints": ["Received money is positive, sent money is negative.", "Make one list of (account, signed amount) and sum it."], "explain": "Turning each transfer into a + row for the receiver and a − row for the sender makes the net a plain sum." }, { "id": "m15-no-transfers", "level": "medium", "title": "Never paid into", "dataset": "bank", "tables": ["accounts", "transfers"], "topics": ["exists-in"], "prompt": "List the account id of every account that has never received money: it is never the `to_account` of a transfer.", "solution": "SELECT a.account_id\nFROM accounts a\nWHERE NOT EXISTS (\n  SELECT 1 FROM transfers t\n  WHERE t.to_account = a.account_id\n);\n", "hints": ["`NOT EXISTS (subquery)` is true when the subquery finds nothing.", "Be careful with `NOT IN` when the list can contain NULL."], "explain": "NOT EXISTS checks, for each account, whether any transfer pays into it. `NOT IN (SELECT to_account FROM transfers)` would return nothing at all, because that list contains NULLs (the withdrawals)." }, { "id": "m16-age-groups", "level": "medium", "title": "Clients by decade of birth", "dataset": "bank", "tables": ["clients"], "topics": ["group-by", "data-types"], "prompt": "Group clients by the decade they were born in (1960, 1970, …). Show the decade and the number of clients, in decade order.", "ordered": true, "solution": "SELECT (extract(year FROM born_on)::int / 10) * 10 AS decade, count(*) AS clients\nFROM clients\nGROUP BY decade\nORDER BY decade;\n", "hints": ["`extract(year FROM born_on)` gives the year.", "Integer division by 10, times 10, rounds down to the decade."], "explain": "1988 / 10 = 198 in integer arithmetic; × 10 gives 1980." }, { "id": "m17-monthly-transfer-volume", "level": "medium", "title": "Largest transfer each month", "dataset": "bank", "tables": ["transfers"], "topics": ["group-by", "aggregates"], "prompt": "For each calendar month that has transfers, show the month (first day, as a date), the number of transfers and the largest amount. In month order.", "ordered": true, "solution": "SELECT date_trunc('month', made_at)::date AS month, count(*) AS transfers, max(amount) AS largest\nFROM transfers\nGROUP BY month\nORDER BY month;\n", "hints": ["Group by `date_trunc('month', made_at)`.", "Two aggregates in one SELECT."], "explain": "One GROUP BY can feed several aggregates at once." }, { "id": "m18-deactivate-small", "level": "medium", "title": "Close the empty accounts", "dataset": "bank", "tables": ["accounts"], "topics": ["update", "where"], "prompt": "Close every open current account whose balance is under 50: set its `closed_on` to `2025-12-31`. Don't touch accounts that are already closed.", "check": "SELECT account_id, closed_on FROM accounts ORDER BY account_id;", "solution": "UPDATE accounts\nSET closed_on = '2025-12-31'\nWHERE kind = 'current' AND balance < 50 AND closed_on IS NULL;\n", "hints": ["UPDATE … SET … WHERE.", "Three conditions: kind, balance, still open."], "explain": "The WHERE picks exactly the rows to change. Without `closed_on IS NULL`, an account closed earlier would get its date overwritten. The answer is checked by reading the whole table afterwards." }, { "id": "m19-managers-team-size", "level": "medium", "title": "Team sizes", "dataset": "staff", "tables": ["employees"], "topics": ["self-join", "group-by"], "prompt": "For every manager (anyone someone reports to), show the manager's full name and how many people report directly to them. Most reports first, then by name.", "ordered": true, "solution": "SELECT m.full_name, count(*) AS reports\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nGROUP BY m.emp_id, m.full_name\nORDER BY reports DESC, m.full_name;\n", "hints": ["Join employees to employees on `manager_id`.", "Group by the manager side."], "explain": "Each employee row is joined to its manager's row, so counting per manager counts direct reports." }, { "id": "m20-earns-more-than-boss", "level": "medium", "title": "Close to the boss", "dataset": "staff", "tables": ["employees"], "topics": ["self-join"], "prompt": "List the full name, salary and manager's salary of anyone who earns at least 85% of what their own manager earns.", "solution": "SELECT e.full_name, e.salary, m.salary AS manager_salary\nFROM employees e\nJOIN employees m ON m.emp_id = e.manager_id\nWHERE e.salary >= 0.85 * m.salary;\n", "hints": ["Self-join employee to manager.", "Compare the two salaries in WHERE."], "explain": "With both rows side by side, comparing their salaries is an ordinary WHERE." }, { "id": "m21-busiest-people", "level": "medium", "title": "Over-committed", "dataset": "staff", "tables": ["employees", "assignments"], "topics": ["group-by", "having", "inner-join"], "prompt": "Some people are assigned to more than one project. List the full name and total weekly hours of anyone whose assignments add up to more than 40 hours. Order by hours, most first, then by name.", "ordered": true, "solution": "SELECT e.full_name, sum(a.hours_week) AS hours\nFROM employees e\nJOIN assignments a ON a.emp_id = e.emp_id\nGROUP BY e.emp_id, e.full_name\nHAVING sum(a.hours_week) > 40\nORDER BY hours DESC, e.full_name;\n", "hints": ["Sum hours per person.", "HAVING for the > 40 test."], "explain": "Group per person, sum the hours, keep the groups over 40." }, { "id": "m22-unassigned", "level": "medium", "title": "Not on any project", "dataset": "staff", "tables": ["employees", "assignments"], "topics": ["exists-in", "left-join"], "prompt": "List the full name of every employee who has no project assignment, ordered by name.", "ordered": true, "solution": "SELECT full_name\nFROM employees e\nWHERE NOT EXISTS (SELECT 1 FROM assignments a WHERE a.emp_id = e.emp_id)\nORDER BY full_name;\n", "hints": ["NOT EXISTS or LEFT JOIN … IS NULL."], "explain": "For each employee, the subquery looks for any assignment; NOT EXISTS keeps those with none." }, { "id": "m23-dept-payroll-share", "level": "medium", "title": "Share of payroll", "dataset": "staff", "tables": ["employees", "departments"], "topics": ["window-functions", "aggregates"], "prompt": "For each department, show its name, its total salary, and that total as a percentage of the whole company's salaries, rounded to 1 decimal. Leave out people with no department from both. Highest share first.", "ordered": true, "solution": "SELECT d.name, sum(e.salary) AS payroll,\n       round(100 * sum(e.salary) / sum(sum(e.salary)) OVER (), 1) AS pct\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nGROUP BY d.dept_id, d.name\nORDER BY pct DESC, d.name;\n", "hints": ["A window function can run over the grouped rows: `sum(sum(salary)) OVER ()`.", "Or divide by a subquery that sums all salaries."], "explain": "`OVER ()` with no partition means 'over all rows of the result', so `sum(sum(salary)) OVER ()` is the company total, next to each department's own sum." }, { "id": "m24-salary-rank-in-dept", "level": "medium", "title": "Rank within the department", "dataset": "staff", "tables": ["employees"], "topics": ["rank-dense-rank", "window-functions"], "prompt": "For every employee with a department, show full name, dept_id, salary and their salary rank inside their department (1 = highest; equal salaries share a rank and the next rank is not skipped). Order by dept_id, then rank, then name.", "ordered": true, "solution": "SELECT full_name, dept_id, salary,\n       dense_rank() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank\nFROM employees\nWHERE dept_id IS NOT NULL\nORDER BY dept_id, salary_rank, full_name;\n", "hints": ["'Not skipped' means `dense_rank`, not `rank`.", "PARTITION BY dept_id."], "explain": "`dense_rank` gives 1, 1, 2 for a tie; `rank` would give 1, 1, 3." }, { "id": "m25-give-raise", "level": "medium", "title": "Raise for Support", "dataset": "staff", "tables": ["employees", "departments"], "topics": ["update", "subqueries"], "prompt": "Give everyone in the department named Support a 5% raise, rounded to 2 decimals.", "check": "SELECT emp_id, salary FROM employees ORDER BY emp_id;", "solution": "UPDATE employees\nSET salary = round(salary * 1.05, 2)\nWHERE dept_id = (SELECT dept_id FROM departments WHERE name = 'Support');\n", "hints": ["Find Support's dept_id with a subquery.", "`round(salary * 1.05, 2)`."], "explain": "The subquery turns the department's name into its id, so the UPDATE needs no join. Checked by reading every salary afterwards." }, { "id": "m26-busiest-doctor", "level": "medium", "title": "Appointments per doctor", "dataset": "clinic", "tables": ["doctors", "appointments"], "topics": ["left-join", "group-by"], "prompt": "For every doctor, show their full name and how many appointments they had that were attended. Include doctors with none (count 0). Most first, then by name.", "ordered": true, "solution": "SELECT d.full_name, count(a.appt_id) AS attended\nFROM doctors d\nLEFT JOIN appointments a ON a.doctor_id = d.doctor_id AND a.status = 'attended'\nGROUP BY d.doctor_id, d.full_name\nORDER BY attended DESC, d.full_name;\n", "hints": ["Put the status test in the ON clause, not WHERE, or doctors with none disappear.", "`count(a.appt_id)` counts 0 for no match."], "explain": "With LEFT JOIN, a condition in WHERE would remove the doctors whose appointment columns are NULL. In ON, it only limits which appointments match." }, { "id": "m27-patient-ages", "level": "medium", "title": "Children seen", "dataset": "clinic", "tables": ["patients", "appointments"], "topics": ["exists-in", "data-types"], "prompt": "List the full name of every patient who was under 18 on 1 March 2025 and has at least one appointment. Order by name.", "ordered": true, "solution": "SELECT p.full_name\nFROM patients p\nWHERE age(date '2025-03-01', p.born_on) < interval '18 years'\n  AND EXISTS (SELECT 1 FROM appointments a WHERE a.patient_id = p.patient_id)\nORDER BY p.full_name;\n", "hints": ["`age(date1, date2)` gives an interval.", "EXISTS for 'has at least one appointment'."], "explain": "`age()` returns years, months and days between two dates; comparing it to `interval '18 years'` tests the age." }, { "id": "m28-prescription-days", "level": "medium", "title": "Most prescribed medicine", "dataset": "clinic", "tables": ["medicines", "prescriptions"], "topics": ["inner-join", "group-by"], "prompt": "For each medicine that has been prescribed, show its name and the total number of doses prescribed (daily doses × days, added up). Most doses first, then by name.", "ordered": true, "solution": "SELECT m.name, sum(p.daily_doses * p.days) AS doses\nFROM prescriptions p\nJOIN medicines m ON m.medicine_id = p.medicine_id\nGROUP BY m.medicine_id, m.name\nORDER BY doses DESC, m.name;\n", "hints": ["Doses per prescription = daily_doses * days."], "explain": "Compute per row, sum per medicine." }, { "id": "m29-no-show-rate", "level": "medium", "title": "No-show rate by weekday", "dataset": "clinic", "tables": ["appointments"], "topics": ["case", "group-by"], "prompt": "For each day of the week that has appointments, show the weekday number (`extract(isodow …)`, 1 = Monday) and the percentage of its appointments that were no-shows, rounded to 1 decimal. Order by weekday.", "ordered": true, "solution": "SELECT extract(isodow FROM starts_at)::int AS weekday,\n       round(100.0 * count(*) FILTER (WHERE status = 'no_show') / count(*), 1) AS no_show_pct\nFROM appointments\nGROUP BY weekday\nORDER BY weekday;\n", "hints": ["`count(*) FILTER (WHERE …)` counts only some rows of the group.", "Or `sum(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END)`."], "explain": "FILTER lets one aggregate count a subset of the group while `count(*)` counts it all." }, { "id": "m30-double-booked-patients", "level": "medium", "title": "Each patient's latest visit", "dataset": "clinic", "tables": ["appointments", "patients"], "topics": ["order-by", "window-functions"], "prompt": "For each patient with appointments, show their full name, the start time and the status of their most recent appointment. Order by name.", "ordered": true, "solution": "SELECT full_name, starts_at, status\nFROM (\n  SELECT DISTINCT ON (p.patient_id) p.full_name, a.starts_at, a.status\n  FROM appointments a\n  JOIN patients p ON p.patient_id = a.patient_id\n  ORDER BY p.patient_id, a.starts_at DESC\n) latest\nORDER BY full_name;\n", "hints": ["PostgreSQL's `DISTINCT ON (x)` keeps the first row of each x, in ORDER BY order.", "Or number each patient's appointments with `row_number()` and keep number 1."], "explain": "DISTINCT ON keeps one row per patient: the first after sorting that patient's appointments newest first. Its ORDER BY must start with the DISTINCT ON columns, so a second, outer query sorts the result by name." }, { "id": "m31-cancel-future", "level": "medium", "title": "Dr. Price is away", "dataset": "clinic", "tables": ["appointments", "doctors"], "topics": ["update", "subqueries"], "prompt": "Dr. Owen Price is away. Mark all of his appointments that are still `booked` as `cancelled`.", "check": "SELECT appt_id, status FROM appointments ORDER BY appt_id;", "solution": "UPDATE appointments\nSET status = 'cancelled'\nWHERE status = 'booked'\n  AND doctor_id = (SELECT doctor_id FROM doctors WHERE full_name = 'Dr. Owen Price');\n", "hints": ["Only `booked` ones change.", "Find his doctor_id with a subquery."], "explain": "The WHERE combines the doctor and the status, so attended appointments keep their history." }, { "id": "m32-stock-value", "level": "medium", "title": "Stock value per warehouse", "dataset": "warehouse", "tables": ["stock", "items", "warehouses"], "topics": ["inner-join", "group-by"], "prompt": "For each warehouse, show its code and the value of the stock it holds (on hand × unit cost, added up), highest first.", "ordered": true, "solution": "SELECT w.code, sum(s.on_hand * i.unit_cost) AS value\nFROM stock s\nJOIN items i ON i.sku = s.sku\nJOIN warehouses w ON w.warehouse_id = s.warehouse_id\nGROUP BY w.warehouse_id, w.code\nORDER BY value DESC, w.code;\n", "hints": ["The cost lives in `items`, the quantity in `stock`."], "explain": "Join quantity to cost, multiply per row, sum per warehouse." }, { "id": "m33-reorder-list", "level": "medium", "title": "Time to reorder", "dataset": "warehouse", "tables": ["stock", "items"], "topics": ["group-by", "having"], "prompt": "Buyers want a safety margin: an item needs reordering when the stock available across all warehouses (on hand minus reserved, added up) is below 2.5 times its `reorder_at` level. List the SKU, name and available quantity of those items, by SKU.", "ordered": true, "solution": "SELECT i.sku, i.name, sum(s.on_hand - s.reserved) AS available\nFROM items i\nJOIN stock s ON s.sku = i.sku\nGROUP BY i.sku, i.name, i.reorder_at\nHAVING sum(s.on_hand - s.reserved) < 2.5 * i.reorder_at\nORDER BY i.sku;\n", "hints": ["Sum available stock per item.", "HAVING can compare to a grouped column like `reorder_at`."], "explain": "`reorder_at` is in the GROUP BY, so HAVING may use it next to the aggregate." }, { "id": "m34-items-not-everywhere", "level": "medium", "title": "Missing from a warehouse", "dataset": "warehouse", "tables": ["items", "warehouses", "stock"], "topics": ["cross-join", "exists-in"], "prompt": "List every (warehouse code, SKU) pair where that warehouse has no stock row at all for that item. Order by code, then SKU.", "ordered": true, "solution": "SELECT w.code, i.sku\nFROM warehouses w\nCROSS JOIN items i\nWHERE NOT EXISTS (\n  SELECT 1 FROM stock s WHERE s.warehouse_id = w.warehouse_id AND s.sku = i.sku\n)\nORDER BY w.code, i.sku;\n", "hints": ["CROSS JOIN makes every warehouse–item pair.", "Then keep the pairs with no stock row."], "explain": "Generate every possible pair, then remove the ones that exist: a common way to find gaps." }, { "id": "m35-damage-by-supplier", "level": "medium", "title": "Damaged goods by supplier", "dataset": "warehouse", "tables": ["movements", "items", "suppliers"], "topics": ["inner-join", "group-by"], "prompt": "For each supplier whose items have been damaged, show the supplier name and the number of units damaged (as a positive number). Most first, then by name.", "ordered": true, "solution": "SELECT su.name, -sum(m.change) AS damaged\nFROM movements m\nJOIN items i ON i.sku = m.sku\nJOIN suppliers su ON su.supplier_id = i.supplier_id\nWHERE m.reason = 'damaged'\nGROUP BY su.supplier_id, su.name\nORDER BY damaged DESC, su.name;\n", "hints": ["Damage movements have negative `change`.", "Negate the sum to make it positive."], "explain": "Filter to damage, follow item → supplier, sum and flip the sign." }, { "id": "m36-followers-count", "level": "medium", "title": "Most followed", "dataset": "social", "tables": ["users", "follows"], "topics": ["left-join", "group-by"], "prompt": "Show every user's handle and their number of followers, including users with none. Most followers first, then by handle.", "ordered": true, "solution": "SELECT u.handle, count(f.follower_id) AS followers\nFROM users u\nLEFT JOIN follows f ON f.followee_id = u.user_id\nGROUP BY u.user_id, u.handle\nORDER BY followers DESC, u.handle;\n", "hints": ["Followers of X are rows where `followee_id = X`.", "LEFT JOIN so nobody is dropped."], "explain": "Count the matched follower ids; for users with no followers the LEFT JOIN gives NULL, which `count` skips, so 0." }, { "id": "m37-mutual-follows", "level": "medium", "title": "Mutual follows", "dataset": "social", "tables": ["follows", "users"], "topics": ["self-join"], "prompt": "Two users are friends if each follows the other. List each friendly pair once, as two handles with the alphabetically smaller handle first. Order by the first handle, then the second.", "ordered": true, "solution": "SELECT ua.handle AS a, ub.handle AS b\nFROM follows f1\nJOIN follows f2 ON f2.follower_id = f1.followee_id AND f2.followee_id = f1.follower_id\nJOIN users ua ON ua.user_id = f1.follower_id\nJOIN users ub ON ub.user_id = f1.followee_id\nWHERE ua.handle < ub.handle\nORDER BY a, b;\n", "hints": ["Join follows to itself with the two ids swapped.", "Each pair appears twice; keep the one where the first handle sorts first."], "explain": "The swapped self-join finds both directions. `ua.handle < ub.handle` keeps exactly one of the two rows per pair." }, { "id": "m38-most-liked-post", "level": "medium", "title": "Most liked posts", "dataset": "social", "tables": ["posts", "likes", "users"], "topics": ["inner-join", "group-by", "limit-offset"], "prompt": "Show the post id, the author's handle and the number of likes for the 3 most liked posts. Ties broken by lower post id.", "ordered": true, "solution": "SELECT p.post_id, u.handle, count(*) AS likes\nFROM likes l\nJOIN posts p ON p.post_id = l.post_id\nJOIN users u ON u.user_id = p.author_id\nGROUP BY p.post_id, u.handle\nORDER BY likes DESC, p.post_id\nLIMIT 3;\n", "hints": ["Count likes per post, then join the author.", "ORDER BY then LIMIT 3."], "explain": "Group per post, sort by count with a tie-breaker, keep three." }, { "id": "m39-weekend-tags", "level": "medium", "title": "Weekend posters", "dataset": "social", "tables": ["tags", "posts", "users"], "topics": ["inner-join", "distinct"], "prompt": "List the handles of users who wrote at least one post tagged `weekend`, once each, alphabetically.", "ordered": true, "solution": "SELECT DISTINCT u.handle\nFROM tags t\nJOIN posts p ON p.post_id = t.post_id\nJOIN users u ON u.user_id = p.author_id\nWHERE t.tag = 'weekend'\nORDER BY u.handle;\n", "hints": ["tag → post → author.", "DISTINCT because one user may have several such posts."], "explain": "The join can produce the same user several times; DISTINCT keeps one." }, { "id": "m40-delete-old-likes", "level": "medium", "title": "Unlike your own replies", "dataset": "social", "tables": ["likes", "posts"], "topics": ["delete", "exists-in"], "prompt": "Remove every like that a user gave to a reply (a post with `reply_to` set) that they wrote themselves. If there are none, nothing changes.", "check": "SELECT user_id, post_id FROM likes ORDER BY user_id, post_id;", "setup": "INSERT INTO likes SELECT p.author_id, p.post_id, p.posted_at + interval '1 hour' FROM posts p WHERE p.reply_to IS NOT NULL AND p.post_id % 2 = 0 ON CONFLICT DO NOTHING;", "solution": "DELETE FROM likes l\nUSING posts p\nWHERE p.post_id = l.post_id\n  AND p.reply_to IS NOT NULL\n  AND p.author_id = l.user_id;\n", "hints": ["`DELETE … USING other_table WHERE …` joins in a DELETE.", "The like's user must be the post's author."], "explain": "DELETE … USING lets the WHERE look at the post a like belongs to. A subquery with EXISTS works as well." }, { "id": "h01-category-paths", "level": "hard", "title": "Category breadcrumbs", "dataset": "shop", "tables": ["categories"], "topics": ["recursive-cte"], "prompt": "Categories nest: `parent_id` points to the parent. Show every category's id and its full path from the top, with names joined by ` > ` (for example `Home > Kitchen`). Order by path.", "ordered": true, "solution": "WITH RECURSIVE tree AS (\n  SELECT category_id, name::text AS path\n  FROM categories\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT c.category_id, t.path || ' > ' || c.name\n  FROM categories c\n  JOIN tree t ON t.category_id = c.parent_id\n)\nSELECT category_id, path\nFROM tree\nORDER BY path;\n", "hints": ["Start from the top-level categories (no parent).", "The recursive part joins children to the rows found so far and extends the path."], "explain": "A recursive CTE starts with the roots, then repeatedly adds the children of what it has found, building the path as it goes. It stops when no new children appear.", "tweak": "INSERT INTO categories VALUES (11, 'Cookware', 2), (12, 'Cast iron', 11);" }, { "id": "h02-category-revenue-rollup", "level": "hard", "title": "Revenue including subcategories", "dataset": "shop", "tables": ["categories", "products", "order_items", "orders"], "topics": ["recursive-cte", "group-by"], "prompt": "Revenue (quantity × unit price over delivered orders) belongs to a product's category and to every category above it. For each top-level category (no parent), show its name and the revenue of everything under it. Highest first, then by name; include top-level categories that earned 0.", "ordered": true, "solution": "WITH RECURSIVE under AS (\n  SELECT category_id AS top_id, category_id\n  FROM categories\n  WHERE parent_id IS NULL\n  UNION ALL\n  SELECT u.top_id, c.category_id\n  FROM categories c\n  JOIN under u ON c.parent_id = u.category_id\n), sales AS (\n  SELECT p.category_id, sum(oi.quantity * oi.unit_price) AS revenue\n  FROM order_items oi\n  JOIN orders o ON o.order_id = oi.order_id AND o.status = 'delivered'\n  JOIN products p ON p.product_id = oi.product_id\n  GROUP BY p.category_id\n)\nSELECT t.name, coalesce(sum(s.revenue), 0) AS revenue\nFROM under u\nJOIN categories t ON t.category_id = u.top_id\nLEFT JOIN sales s ON s.category_id = u.category_id\nGROUP BY t.category_id, t.name\nORDER BY revenue DESC, t.name;\n", "hints": ["First map every category to its top-level ancestor with a recursive CTE.", "Then add revenue per category and roll it up through that map."], "explain": "The recursive CTE pairs each top category with itself and all its descendants. Joining sales by category and grouping by the top category sums the whole subtree." }, { "id": "h03-running-revenue", "level": "hard", "title": "Running revenue", "dataset": "shop", "tables": ["orders", "order_items"], "topics": ["running-totals", "window-functions"], "prompt": "For every delivered order, show the order id, the date it was placed, its total, and the running total of delivered revenue up to and including that order (in order of `ordered_at`, then order id).", "ordered": true, "solution": "WITH totals AS (\n  SELECT o.order_id, o.ordered_at, sum(oi.quantity * oi.unit_price) AS total\n  FROM orders o\n  JOIN order_items oi ON oi.order_id = o.order_id\n  WHERE o.status = 'delivered'\n  GROUP BY o.order_id, o.ordered_at\n)\nSELECT order_id, ordered_at::date AS placed, total,\n       sum(total) OVER (ORDER BY ordered_at, order_id) AS running\nFROM totals\nORDER BY ordered_at, order_id;\n", "hints": ["Compute each order's total first.", "`sum(total) OVER (ORDER BY …)` adds up everything up to the current row."], "explain": "With an ORDER BY inside OVER, `sum` becomes a running sum: each row sees the rows before it in that order. Including order_id breaks ties so the order is fixed." }, { "id": "h04-days-between-orders", "level": "hard", "title": "Gaps between a customer's orders", "dataset": "shop", "tables": ["orders", "customers"], "topics": ["lead-lag", "window-functions"], "prompt": "For each customer, find the longest gap in whole days between two of their consecutive orders (by `ordered_at`). Show the full name and the gap. Longest first, then by name; skip customers with fewer than two orders.", "ordered": true, "solution": "WITH gaps AS (\n  SELECT customer_id,\n         ordered_at::date - lag(ordered_at::date) OVER (PARTITION BY customer_id ORDER BY ordered_at) AS gap\n  FROM orders\n)\nSELECT c.full_name, max(g.gap) AS longest_gap\nFROM gaps g\nJOIN customers c ON c.customer_id = g.customer_id\nWHERE g.gap IS NOT NULL\nGROUP BY c.customer_id, c.full_name\nORDER BY longest_gap DESC, c.full_name;\n", "hints": ["`lag(x) OVER (PARTITION BY customer ORDER BY time)` gives the previous order's value.", "Subtracting two dates gives a number of days."], "explain": "lag looks one row back inside each customer's ordered orders. The first order has no previous one, so its gap is NULL and is dropped." }, { "id": "h05-first-order-cohort", "level": "hard", "title": "Customers by first-order month", "dataset": "shop", "tables": ["orders"], "topics": ["cte", "group-by"], "prompt": "Group customers by the month of their first order (any status). For each month, show the month (first day, as a date), how many customers started then, and how many of those ever placed a second order. In month order.", "ordered": true, "solution": "WITH firsts AS (\n  SELECT customer_id, min(ordered_at) AS first_at, count(*) AS n\n  FROM orders\n  GROUP BY customer_id\n)\nSELECT date_trunc('month', first_at)::date AS cohort,\n       count(*) AS customers,\n       count(*) FILTER (WHERE n >= 2) AS came_back\nFROM firsts\nGROUP BY cohort\nORDER BY cohort;\n", "hints": ["One row per customer: first order time and number of orders.", "Then group those rows by month."], "explain": "Two levels of grouping: first per customer, then per cohort month. FILTER counts the returning customers inside each cohort." }, { "id": "h06-pivot-status", "level": "hard", "title": "Orders by status, one row per month", "dataset": "shop", "tables": ["orders"], "topics": ["aggregates", "case"], "prompt": "Make a table with one row per month of 2025 that has orders: the month (first day, as a date), then the number of delivered, cancelled and returned orders as three columns named `delivered`, `cancelled`, `returned`. In month order.", "ordered": true, "solution": "SELECT date_trunc('month', ordered_at)::date AS month,\n       count(*) FILTER (WHERE status = 'delivered') AS delivered,\n       count(*) FILTER (WHERE status = 'cancelled') AS cancelled,\n       count(*) FILTER (WHERE status = 'returned') AS returned\nFROM orders\nWHERE ordered_at >= '2025-01-01' AND ordered_at < '2026-01-01'\nGROUP BY month\nORDER BY month;\n", "hints": ["One aggregate per output column, each counting a different status.", "`count(*) FILTER (WHERE …)` or `sum(CASE …)`."], "explain": "A pivot turns values of one column into columns. In SQL that's one filtered aggregate per new column." }, { "id": "h07-upsert-stock", "level": "hard", "title": "Restock with an upsert", "dataset": "shop", "tables": ["products"], "topics": ["insert", "unique-constraints"], "prompt": "A delivery arrives: 20 more of product 4, 15 more of product 12, and a brand-new product 30 called `Enamel mug` in category 2 at price 13.50 with 40 in stock. Apply it in one statement that inserts new products and adds to the stock of existing ones.", "check": "SELECT product_id, name, stock FROM products ORDER BY product_id;", "solution": "INSERT INTO products (product_id, name, category_id, price, stock)\nVALUES (4, 'Ceramic pour-over', 2, 24.00, 20),\n       (12, 'Pruning shears', 6, 23.40, 15),\n       (30, 'Enamel mug', 2, 13.50, 40)\nON CONFLICT (product_id) DO UPDATE\nSET stock = products.stock + EXCLUDED.stock;\n", "hints": ["`INSERT … ON CONFLICT (key) DO UPDATE SET …`.", "`EXCLUDED` is the row you tried to insert; `products.stock` is the one already there."], "explain": "ON CONFLICT turns a duplicate key into an UPDATE of the existing row. Adding `EXCLUDED.stock` to the current stock applies the delivery to both new and existing products in one go." }, { "id": "h08-balance-history", "level": "hard", "title": "Statement with running balance", "dataset": "bank", "tables": ["transfers"], "topics": ["running-totals", "union"], "prompt": "Account 101's statement: every transfer in or out of it, in time order (then transfer id). Show the transfer id, `made_at`, the signed amount (positive in, negative out) and the running sum of those amounts.", "ordered": true, "solution": "WITH moves AS (\n  SELECT transfer_id, made_at, amount AS signed FROM transfers WHERE to_account = 101\n  UNION ALL\n  SELECT transfer_id, made_at, -amount FROM transfers WHERE from_account = 101\n)\nSELECT transfer_id, made_at, signed,\n       sum(signed) OVER (ORDER BY made_at, transfer_id) AS running\nFROM moves\nORDER BY made_at, transfer_id;\n", "hints": ["One row per movement, with its sign.", "Running sum with `sum(...) OVER (ORDER BY made_at, transfer_id)`."], "explain": "Signing the amounts makes the balance a plain running sum. The same ORDER BY inside and outside the window keeps them consistent." }, { "id": "h09-largest-per-client", "level": "hard", "title": "Each client's biggest payment", "dataset": "bank", "tables": ["clients", "accounts", "transfers"], "topics": ["row-number", "window-functions"], "prompt": "For each client who has sent money, show their full name, the transfer id and amount of the largest transfer sent from any of their accounts. If two tie, take the earlier transfer (lower id). Order by name.", "ordered": true, "solution": "SELECT full_name, transfer_id, amount\nFROM (\n  SELECT c.full_name, t.transfer_id, t.amount,\n         row_number() OVER (PARTITION BY c.client_id ORDER BY t.amount DESC, t.transfer_id) AS n\n  FROM transfers t\n  JOIN accounts a ON a.account_id = t.from_account\n  JOIN clients c ON c.client_id = a.client_id\n) ranked\nWHERE n = 1\nORDER BY full_name;\n", "hints": ["`row_number()` per client, ordered by amount descending.", "Keep number 1."], "explain": "row_number numbers every client's transfers from largest down, with transfer_id breaking ties. Exactly one row per client gets 1." }, { "id": "h10-quiet-months", "level": "hard", "title": "Months with no transfers", "dataset": "bank", "tables": ["transfers"], "topics": ["left-join", "cte"], "prompt": "Between the month of the first transfer and the month of the last one, which calendar months had no transfer touching account 103 (on either side)? Show each such month as its first day (a date), in order.", "ordered": true, "solution": "WITH bounds AS (\n  SELECT date_trunc('month', min(made_at)) AS lo, date_trunc('month', max(made_at)) AS hi FROM transfers\n), months AS (\n  SELECT generate_series(lo, hi, interval '1 month') AS m FROM bounds\n), busy AS (\n  SELECT DISTINCT date_trunc('month', made_at) AS m\n  FROM transfers\n  WHERE from_account = 103 OR to_account = 103\n)\nSELECT m::date AS month\nFROM months\nWHERE m NOT IN (SELECT m FROM busy)\nORDER BY month;\n", "hints": ["`generate_series(start, end, interval '1 month')` makes every month in between.", "Then remove the months where account 103 had activity."], "explain": "To find what's missing you first need the full list of what could be there. generate_series builds it; an anti-join removes the busy months." }, { "id": "h11-streaks", "level": "hard", "title": "Longest run of deposits", "dataset": "bank", "tables": ["transfers"], "topics": ["row-number", "window-functions"], "prompt": "Look at account 101's transfers in time order (then id). A run is a stretch of consecutive transfers going the same way (all into 101, or all out of it). Show the direction (`in` or `out`) and the length of the longest run in each direction.", "solution": "WITH moves AS (\n  SELECT transfer_id, made_at, CASE WHEN to_account = 101 THEN 'in' ELSE 'out' END AS dir\n  FROM transfers\n  WHERE to_account = 101 OR from_account = 101\n), numbered AS (\n  SELECT dir,\n         row_number() OVER (ORDER BY made_at, transfer_id)\n       - row_number() OVER (PARTITION BY dir ORDER BY made_at, transfer_id) AS island\n  FROM moves\n), runs AS (\n  SELECT dir, island, count(*) AS len FROM numbered GROUP BY dir, island\n)\nSELECT dir, max(len) AS longest\nFROM runs\nGROUP BY dir;\n", "hints": ["Gaps and islands: number all rows, and number rows within each direction.", "The difference between the two numbers stays the same along a run."], "explain": "Within a run of the same direction both counters go up together, so their difference is constant; it changes when the run breaks. Grouping by (direction, difference) gives one group per run." }, { "id": "h12-move-money", "level": "hard", "title": "Transfer with a record", "dataset": "bank", "tables": ["accounts", "transfers"], "topics": ["transactions", "cte"], "prompt": "Move 250.00 from account 106 to account 103 at `2025-12-01 10:00` with memo `rent`: take it from 106's balance, add it to 103's, and record the transfer with the next transfer id. Do it in a single statement.", "check": "SELECT (SELECT json_agg(json_build_array(account_id, balance) ORDER BY account_id) FROM accounts) AS balances, (SELECT json_agg(json_build_array(transfer_id, from_account, to_account, amount, made_at, memo) ORDER BY transfer_id) FROM transfers) AS transfers;", "solution": "WITH debit AS (\n  UPDATE accounts SET balance = balance - 250.00 WHERE account_id = 106 RETURNING account_id\n), credit AS (\n  UPDATE accounts SET balance = balance + 250.00 WHERE account_id = 103 RETURNING account_id\n)\nINSERT INTO transfers (transfer_id, from_account, to_account, amount, made_at, memo)\nSELECT max(transfer_id) + 1, 106, 103, 250.00, '2025-12-01 10:00', 'rent'\nFROM transfers;\n", "hints": ["Data-changing statements can live inside WITH (`WITH x AS (UPDATE … RETURNING …)`).", "All parts of one statement succeed or fail together."], "explain": "A statement with UPDATEs inside WITH runs as one unit: both balance changes and the new transfer happen together. (Running three statements inside BEGIN … COMMIT is just as correct.)" }, { "id": "h13-org-depth", "level": "hard", "title": "Levels below the CEO", "dataset": "staff", "tables": ["employees"], "topics": ["recursive-cte"], "prompt": "The CEO has no manager and is level 0; people reporting to the CEO are level 1, and so on. Show each level and how many people are on it, in level order.", "ordered": true, "solution": "WITH RECURSIVE chain AS (\n  SELECT emp_id, 0 AS lvl FROM employees WHERE manager_id IS NULL\n  UNION ALL\n  SELECT e.emp_id, c.lvl + 1\n  FROM employees e\n  JOIN chain c ON e.manager_id = c.emp_id\n)\nSELECT lvl AS level, count(*) AS people\nFROM chain\nGROUP BY lvl\nORDER BY lvl;\n", "hints": ["Start at the person with no manager.", "Each step adds the direct reports of the last level, with level + 1."], "explain": "The recursion walks down the reporting tree one level at a time; carrying a counter in the CTE gives each person's depth." }, { "id": "h14-team-salary", "level": "hard", "title": "Cost of each manager's whole team", "dataset": "staff", "tables": ["employees"], "topics": ["recursive-cte", "group-by"], "prompt": "For every manager, add up the salaries of everyone below them, directly or indirectly (not their own). Show the manager's full name, the number of people below them and that total. Largest total first, then by name.", "ordered": true, "solution": "WITH RECURSIVE below AS (\n  SELECT manager_id AS boss, emp_id FROM employees WHERE manager_id IS NOT NULL\n  UNION ALL\n  SELECT b.boss, e.emp_id\n  FROM employees e\n  JOIN below b ON e.manager_id = b.emp_id\n)\nSELECT m.full_name, count(*) AS people, sum(e.salary) AS total\nFROM below b\nJOIN employees m ON m.emp_id = b.boss\nJOIN employees e ON e.emp_id = b.emp_id\nGROUP BY m.emp_id, m.full_name\nORDER BY total DESC, m.full_name;\n", "hints": ["Build (boss, person below) pairs: direct pairs first, then extend each down one level.", "Then sum per boss."], "explain": "Every pair (manager, report) seeds the recursion; each step pairs the same boss with the next level down. The result lists everyone under every manager, so a GROUP BY adds them up." }, { "id": "h15-salary-growth", "level": "hard", "title": "Biggest raise", "dataset": "staff", "tables": ["salary_history", "employees"], "topics": ["lead-lag"], "prompt": "Using salary_history, find the single largest increase between one recorded salary and the next for the same person (in date order). Show the person's full name, the date of the higher salary, and the increase. If several tie, show them all, ordered by name.", "ordered": true, "solution": "WITH steps AS (\n  SELECT emp_id, changed_on,\n         salary - lag(salary) OVER (PARTITION BY emp_id ORDER BY changed_on) AS increase\n  FROM salary_history\n)\nSELECT e.full_name, s.changed_on, s.increase\nFROM steps s\nJOIN employees e ON e.emp_id = s.emp_id\nWHERE s.increase = (SELECT max(increase) FROM steps)\nORDER BY e.full_name, s.changed_on;\n", "hints": ["`lag(salary)` per person in date order gives the previous salary.", "Compare each increase to the maximum to keep ties."], "explain": "lag pairs each salary with the one before it for the same person. The CTE is reused twice: once for the rows, once for the maximum." }, { "id": "h16-all-dept-projects", "level": "hard", "title": "On every project of their department", "dataset": "staff", "tables": ["employees", "projects", "assignments"], "topics": ["exists-in", "correlated-subqueries"], "prompt": "List the full name of every employee who is assigned to every project run by their own department (and whose department runs at least one project). Order by name.", "ordered": true, "solution": "SELECT e.full_name\nFROM employees e\nWHERE EXISTS (SELECT 1 FROM projects p WHERE p.dept_id = e.dept_id)\n  AND NOT EXISTS (\n    SELECT 1 FROM projects p\n    WHERE p.dept_id = e.dept_id\n      AND NOT EXISTS (SELECT 1 FROM assignments a WHERE a.emp_id = e.emp_id AND a.project_id = p.project_id)\n  )\nORDER BY e.full_name;\n", "hints": ["'Every project' = there is no project they're missing.", "That's a NOT EXISTS inside a NOT EXISTS (relational division)."], "explain": "Read it as: there is no project of my department that I'm not on. Double negation is the standard way to say 'for all' in SQL. Counting projects per person and comparing totals works too." }, { "id": "h17-median-salary", "level": "hard", "title": "Median salary per department", "dataset": "staff", "tables": ["employees", "departments"], "topics": ["aggregates", "group-by"], "prompt": "For each department with people, show its name and the median salary of its people. Order by name.", "ordered": true, "solution": "SELECT d.name, percentile_cont(0.5) WITHIN GROUP (ORDER BY e.salary) AS median_salary\nFROM employees e\nJOIN departments d ON d.dept_id = e.dept_id\nGROUP BY d.dept_id, d.name\nORDER BY d.name;\n", "hints": ["`percentile_cont(0.5) WITHIN GROUP (ORDER BY x)` is the median.", "With an even count it averages the two middle values."], "explain": "Ordered-set aggregates like percentile_cont need the values sorted, given by WITHIN GROUP. 0.5 is the middle." }, { "id": "h18-project-overlap", "level": "hard", "title": "Overlapping projects", "dataset": "staff", "tables": ["projects"], "topics": ["self-join", "null-handling"], "prompt": "Two projects of the same department overlap if their date ranges share at least one day. A project with no end date is still running (treat it as running for ever). List each overlapping pair once, as two project names with the lower project id first. Order by the first name, then the second.", "ordered": true, "solution": "SELECT a.name AS first, b.name AS second\nFROM projects a\nJOIN projects b ON b.dept_id = a.dept_id AND b.project_id > a.project_id\nWHERE a.starts_on <= coalesce(b.ends_on, 'infinity'::date)\n  AND b.starts_on <= coalesce(a.ends_on, 'infinity'::date)\nORDER BY first, second;\n", "hints": ["Two ranges overlap when each one starts before the other ends.", "`coalesce(ends_on, 'infinity'::date)` turns 'no end' into a date later than all others."], "explain": "The overlap test `a.start <= b.end AND b.start <= a.end` covers every case. `b.project_id > a.project_id` lists each pair once.", "tweak": "INSERT INTO projects VALUES (9, 'Search tuning', 1, '2025-02-03', '2025-06-27'), (10, 'Pricing page', 2, '2025-03-03', NULL);" }, { "id": "h19-doctor-utilisation", "level": "hard", "title": "Busiest day for each doctor", "dataset": "clinic", "tables": ["appointments", "doctors"], "topics": ["rank-dense-rank", "group-by"], "prompt": "For each doctor, find the day with the most booked minutes (all statuses count). Show the doctor's full name, the day and the minutes. If a doctor has several days tied for most, show each. Order by name, then day.", "ordered": true, "solution": "WITH per_day AS (\n  SELECT doctor_id, starts_at::date AS day, sum(minutes) AS minutes,\n         rank() OVER (PARTITION BY doctor_id ORDER BY sum(minutes) DESC) AS r\n  FROM appointments\n  GROUP BY doctor_id, starts_at::date\n)\nSELECT d.full_name, p.day, p.minutes\nFROM per_day p\nJOIN doctors d ON d.doctor_id = p.doctor_id\nWHERE p.r = 1\nORDER BY d.full_name, p.day;\n", "hints": ["Group by doctor and day first.", "A window function can rank the grouped rows: `rank() OVER (PARTITION BY doctor_id ORDER BY sum(minutes) DESC)`."], "explain": "Window functions run after GROUP BY, so they can rank the groups. rank keeps ties." }, { "id": "h20-allergy-conflict", "level": "hard", "title": "Prescriptions to double-check", "dataset": "clinic", "tables": ["patients", "appointments", "prescriptions", "medicines"], "topics": ["inner-join", "exists-in"], "prompt": "The pharmacist wants to review prescriptions given to patients who have at least one allergy on file. For each such prescription, show the patient's full name, the medicine name and the appointment's date. Order by patient name, then date, then medicine.", "ordered": true, "solution": "SELECT p.full_name, m.name AS medicine, a.starts_at::date AS day\nFROM prescriptions pr\nJOIN appointments a ON a.appt_id = pr.appt_id\nJOIN patients p ON p.patient_id = a.patient_id\nJOIN medicines m ON m.medicine_id = pr.medicine_id\nWHERE cardinality(p.allergies) > 0\nORDER BY p.full_name, day, medicine;\n", "hints": ["prescription → appointment → patient, and prescription → medicine.", "`cardinality(array)` is the number of elements."], "explain": "Four tables joined in a chain; the array test keeps patients with any allergy." }, { "id": "h21-return-within-week", "level": "hard", "title": "Back within a week", "dataset": "clinic", "tables": ["appointments", "patients"], "topics": ["lead-lag", "window-functions"], "prompt": "Find attended appointments that were followed by the same patient's next appointment (any status) within 7 days. Show the patient's full name, the attended appointment's date and the next appointment's date. Order by name, then date.", "ordered": true, "solution": "WITH seq AS (\n  SELECT patient_id, status, starts_at,\n         lead(starts_at) OVER (PARTITION BY patient_id ORDER BY starts_at) AS next_at\n  FROM appointments\n)\nSELECT p.full_name, s.starts_at::date AS visit, s.next_at::date AS next_visit\nFROM seq s\nJOIN patients p ON p.patient_id = s.patient_id\nWHERE s.status = 'attended'\n  AND s.next_at <= s.starts_at + interval '7 days'\nORDER BY p.full_name, visit;\n", "hints": ["`lead(starts_at)` gives the patient's next appointment.", "Filter after the window function, in an outer query."], "explain": "lead must see all the patient's appointments, so the status filter has to come after it, in the outer query. Filtering first would skip cancelled next visits." }, { "id": "h22-longest-break", "level": "hard", "title": "Each doctor's longest break", "dataset": "clinic", "tables": ["appointments", "doctors"], "topics": ["lead-lag", "window-functions"], "prompt": "Cancelled appointments don't count. For each doctor, find the longest break between the end of one appointment (start + minutes) and the start of their next one. Show the doctor's full name, when the break starts, and its length in hours rounded to 1 decimal. If a doctor has tied longest breaks, show each. Order by name, then start.", "ordered": true, "solution": "WITH visits AS (\n  SELECT doctor_id, starts_at, starts_at + minutes * interval '1 minute' AS ends_at\n  FROM appointments\n  WHERE status <> 'cancelled'\n), breaks AS (\n  SELECT doctor_id, ends_at AS break_from,\n         lead(starts_at) OVER (PARTITION BY doctor_id ORDER BY starts_at) - ends_at AS gap\n  FROM visits\n), ranked AS (\n  SELECT doctor_id, break_from, gap, rank() OVER (PARTITION BY doctor_id ORDER BY gap DESC) AS r\n  FROM breaks\n  WHERE gap IS NOT NULL\n)\nSELECT d.full_name, r.break_from, round(extract(epoch FROM r.gap) / 3600, 1) AS hours\nFROM ranked r\nJOIN doctors d ON d.doctor_id = r.doctor_id\nWHERE r.r = 1\nORDER BY d.full_name, r.break_from;\n", "hints": ["End time = start + minutes × 1 minute.", "`lead(starts_at)` per doctor gives the next start; the break is next start minus this end.", "Rank the breaks per doctor and keep rank 1."], "explain": "Pairing each appointment's end with the next start (lead) turns a break into a subtraction of two timestamps. `extract(epoch FROM interval)` gives seconds, so / 3600 gives hours.", "tweak": "UPDATE appointments SET status = 'cancelled' WHERE appt_id IN (12, 31, 55);" }, { "id": "h23-stock-from-movements", "level": "hard", "title": "Rebuild a stock level", "dataset": "warehouse", "tables": ["movements"], "topics": ["running-totals", "window-functions"], "prompt": "For SKU `ST-530` in warehouse 1, show every movement in time order with its `moved_at`, its change, and the running total of changes so far.", "ordered": true, "solution": "SELECT moved_at, change,\n       sum(change) OVER (ORDER BY moved_at, movement_id) AS running\nFROM movements\nWHERE sku = 'ST-530' AND warehouse_id = 1\nORDER BY moved_at, movement_id;\n", "hints": ["A running sum over the movements in time order."], "explain": "The running sum is the net change since the first movement: the same idea a ledger uses.", "tweak": "INSERT INTO movements SELECT max(movement_id) + 1, 1, 'ST-530', 60, 'received', '2025-05-02 09:30' FROM movements;" }, { "id": "h24-busiest-hour", "level": "hard", "title": "Peak picking hour", "dataset": "warehouse", "tables": ["movements", "warehouses"], "topics": ["group-by", "rank-dense-rank"], "prompt": "For each warehouse, which hour of the day (0–23) has the most `picked` movements? Show the warehouse code, the hour and the count. Show every hour that ties for most. Order by code, then hour.", "ordered": true, "solution": "WITH per_hour AS (\n  SELECT warehouse_id, extract(hour FROM moved_at)::int AS hour, count(*) AS picks,\n         rank() OVER (PARTITION BY warehouse_id ORDER BY count(*) DESC) AS r\n  FROM movements\n  WHERE reason = 'picked'\n  GROUP BY warehouse_id, hour\n)\nSELECT w.code, p.hour, p.picks\nFROM per_hour p\nJOIN warehouses w ON w.warehouse_id = p.warehouse_id\nWHERE p.r = 1\nORDER BY w.code, p.hour;\n", "hints": ["`extract(hour FROM moved_at)`.", "Rank the grouped rows per warehouse."], "explain": "Group per warehouse and hour, rank inside each warehouse, keep rank 1 (ties included)." }, { "id": "h25-supplier-share", "level": "hard", "title": "Each supplier's share per warehouse", "dataset": "warehouse", "tables": ["stock", "items", "suppliers", "warehouses"], "topics": ["window-functions", "group-by"], "prompt": "For each warehouse and supplier, show the warehouse code, supplier name, units on hand from that supplier, and that as a percentage of the warehouse's total units, rounded to 1 decimal. Order by code, then percentage (highest first), then supplier name.", "ordered": true, "solution": "SELECT w.code, su.name, sum(s.on_hand) AS units,\n       round(100.0 * sum(s.on_hand) / sum(sum(s.on_hand)) OVER (PARTITION BY w.warehouse_id), 1) AS pct\nFROM stock s\nJOIN items i ON i.sku = s.sku\nJOIN suppliers su ON su.supplier_id = i.supplier_id\nJOIN warehouses w ON w.warehouse_id = s.warehouse_id\nGROUP BY w.warehouse_id, w.code, su.supplier_id, su.name\nORDER BY w.code, pct DESC, su.name;\n", "hints": ["Group by warehouse and supplier.", "`sum(sum(on_hand)) OVER (PARTITION BY warehouse)` is the warehouse total next to each group."], "explain": "The inner sum is per group; the window sum adds those group sums across each warehouse." }, { "id": "h26-transfer-stock", "level": "hard", "title": "Move stock between warehouses", "dataset": "warehouse", "tables": ["stock", "movements"], "topics": ["transactions", "cte"], "prompt": "Move 10 units of `BP-701` from warehouse 1 to warehouse 3 at `2025-07-01 08:00`: lower warehouse 1's on_hand, raise warehouse 3's (creating its stock row if it doesn't exist), and record two `moved` movements (−10 in warehouse 1, +10 in warehouse 3) with the next two movement ids. One statement.", "check": "SELECT (SELECT json_agg(json_build_array(warehouse_id, sku, on_hand, reserved) ORDER BY warehouse_id, sku) FROM stock WHERE sku = 'BP-701') AS stock, (SELECT json_agg(json_build_array(movement_id, warehouse_id, sku, change, reason, moved_at) ORDER BY movement_id) FROM movements WHERE moved_at = '2025-07-01 08:00') AS moves;", "solution": "WITH out_ AS (\n  UPDATE stock SET on_hand = on_hand - 10 WHERE warehouse_id = 1 AND sku = 'BP-701' RETURNING 1\n), in_ AS (\n  INSERT INTO stock (warehouse_id, sku, on_hand) VALUES (3, 'BP-701', 10)\n  ON CONFLICT (warehouse_id, sku) DO UPDATE SET on_hand = stock.on_hand + 10\n  RETURNING 1\n), next_id AS (\n  SELECT max(movement_id) AS m FROM movements\n)\nINSERT INTO movements (movement_id, warehouse_id, sku, change, reason, moved_at)\nSELECT m + 1, 1, 'BP-701', -10, 'moved', timestamp '2025-07-01 08:00' FROM next_id\nUNION ALL\nSELECT m + 2, 3, 'BP-701', 10, 'moved', timestamp '2025-07-01 08:00' FROM next_id;\n", "hints": ["Several data-changing CTEs in one statement.", "For 'create if missing', use `INSERT … ON CONFLICT … DO UPDATE`."], "explain": "The UPDATE, the upsert and the INSERT all run as one statement, so the move happens completely or not at all." }, { "id": "h27-reply-threads", "level": "hard", "title": "Longest conversation", "dataset": "social", "tables": ["posts"], "topics": ["recursive-cte"], "prompt": "A thread starts at a post that isn't a reply; replies (and replies to replies) belong to the same thread. For each thread with at least one reply, show the starting post id and the number of posts in the thread (including the start). Biggest first, then by post id.", "ordered": true, "solution": "WITH RECURSIVE thread AS (\n  SELECT post_id AS root, post_id FROM posts WHERE reply_to IS NULL\n  UNION ALL\n  SELECT t.root, p.post_id\n  FROM posts p\n  JOIN thread t ON p.reply_to = t.post_id\n)\nSELECT root AS start_post, count(*) AS posts\nFROM thread\nGROUP BY root\nHAVING count(*) > 1\nORDER BY posts DESC, root;\n", "hints": ["Carry the root id down the recursion.", "Count per root, keep those with more than one post."], "explain": "Each step finds replies to posts already in a thread and gives them the same root, so grouping by root measures each conversation." }, { "id": "h28-friends-of-friends", "level": "hard", "title": "People you may know", "dataset": "social", "tables": ["follows", "users"], "topics": ["self-join", "exists-in"], "prompt": "Suggestions for `@kiteflyer`: users followed by people `@kiteflyer` follows, who `@kiteflyer` doesn't already follow (and who aren't `@kiteflyer`). Show each suggested handle and how many of `@kiteflyer`'s follows follow them. Most first, then by handle.", "ordered": true, "solution": "WITH me AS (SELECT user_id FROM users WHERE handle = '@kiteflyer')\nSELECT u.handle, count(*) AS via\nFROM follows f1\nJOIN follows f2 ON f2.follower_id = f1.followee_id\nJOIN users u ON u.user_id = f2.followee_id\nWHERE f1.follower_id = (SELECT user_id FROM me)\n  AND f2.followee_id <> (SELECT user_id FROM me)\n  AND NOT EXISTS (SELECT 1 FROM follows x WHERE x.follower_id = (SELECT user_id FROM me) AND x.followee_id = f2.followee_id)\nGROUP BY u.user_id, u.handle\nORDER BY via DESC, u.handle;\n", "hints": ["Two hops: me → friend, friend → candidate.", "Remove me and the people I already follow."], "explain": "Joining follows to itself walks two steps along the graph. NOT EXISTS removes existing follows; counting per candidate shows how many routes lead there." }, { "id": "h29-like-velocity", "level": "hard", "title": "Liked within the hour", "dataset": "social", "tables": ["posts", "likes"], "topics": ["left-join", "group-by"], "prompt": "For each post, show the post id, its total likes and how many of those came within 60 minutes of posting. Include posts with no likes. Order by likes within the hour (most first), then total likes (most first), then post id. Show only the top 5.", "ordered": true, "solution": "SELECT p.post_id, count(l.user_id) AS likes,\n       count(l.user_id) FILTER (WHERE l.liked_at <= p.posted_at + interval '60 minutes') AS first_hour\nFROM posts p\nLEFT JOIN likes l ON l.post_id = p.post_id\nGROUP BY p.post_id\nORDER BY first_hour DESC, likes DESC, p.post_id\nLIMIT 5;\n", "hints": ["LEFT JOIN likes, then two counts with different filters.", "Compare `liked_at` to `posted_at + interval '60 minutes'`."], "explain": "One join, two aggregates: a plain count and a FILTERed count. Sorting on three keys makes the top five fixed." }, { "id": "h30-daily-active", "level": "hard", "title": "Active days in a row", "dataset": "social", "tables": ["posts", "likes", "users"], "topics": ["union", "row-number"], "prompt": "A user is active on a day if they posted or liked anything that day. For each user, find their longest streak of consecutive active days. Show the handle and the streak length. Longest first, then by handle.", "ordered": true, "solution": "WITH days AS (\n  SELECT author_id AS user_id, posted_at::date AS d FROM posts\n  UNION\n  SELECT user_id, liked_at::date FROM likes\n), islands AS (\n  SELECT user_id, d - (row_number() OVER (PARTITION BY user_id ORDER BY d))::int AS grp\n  FROM days\n), streaks AS (\n  SELECT user_id, count(*) AS len FROM islands GROUP BY user_id, grp\n)\nSELECT u.handle, max(s.len) AS longest_streak\nFROM streaks s\nJOIN users u ON u.user_id = s.user_id\nGROUP BY u.user_id, u.handle\nORDER BY longest_streak DESC, u.handle;\n", "hints": ["UNION (not UNION ALL) gives each active day once per user.", "Consecutive dates minus their row number give the same date: that's the island key."], "explain": "For consecutive days, the date and the row number both go up by 1, so `date - row_number` is constant along a streak and jumps after a gap. Group by it to measure each streak." }];
var SQL_RUN_AT = { "what-is-a-database": 1, "tables-rows-columns": 1, "select": 1, "where": 1, "order-by": 1, "limit-offset": 1, "distinct": 1, "null-handling": 1, "data-types": 1, "primary-keys": 1, "unique-constraints": 1, "composite-keys": 1, "foreign-keys": 1, "relationships": 1, "schemas": 1, "insert": 1, "update": 1, "delete": 1, "relational-architecture": 1, "aggregates": 2, "group-by": 2, "having": 2, "inner-join": 2, "left-join": 2, "right-join": 2, "full-outer-join": 2, "cross-join": 2, "self-join": 2, "subqueries": 2, "correlated-subqueries": 2, "union": 2, "exists-in": 2, "case": 2, "cte": 2, "recursive-cte": 2, "window-functions": 2, "row-number": 2, "rank-dense-rank": 2, "lead-lag": 2, "running-totals": 2, "normalization": 3, "denormalization": 3, "functional-dependencies": 3, "pages-and-storage": 3, "btree-indexes": 3, "hash-indexes": 3, "composite-indexes": 3, "covering-indexes": 3, "index-selectivity": 3, "full-table-scan": 3, "index-scan": 3, "execution-plans": 3, "query-optimizer": 3, "nested-loop-join": 3, "hash-join": 3, "merge-join": 3, "explain-analyze": 3, "query-performance": 3, "acid": 4, "transactions": 4, "commit-rollback": 4, "isolation-levels": 4, "dirty-reads": 4, "non-repeatable-reads": 4, "phantom-reads": 4, "optimistic-locking": 4, "pessimistic-locking": 4, "deadlocks": 4, "mvcc": 4, "write-ahead-logging": 4, "connection-pooling": 4, "read-replicas": 4, "replication": 4, "partitioning": 4, "sharding": 4, "failover": 4, "backup-recovery": 4, "migrations": 4 };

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
  if (n != null && !window.LR_SQL_LIVE && !store.get("lr.sql.q." + C0.id) && !lrHas("sql-r" + n))
    return lrWith("sql-r" + n, () => {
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
    const id = b.dataset.sqiopen;
    sqi.open[id] = !sqi.open[id];
    re(id);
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
    sp.schema = await spSchema();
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
  if (!sp.schema) {
    return;
  }
  box.hidden = false;
  box.innerHTML = `<p class="sq-gen-h">Generate rows for a table</p><div class="sq-gen-t" role="radiogroup" aria-label="Table">${sp.schema.map((t, i) => `<button type="button" role="radio" data-gt="${esc5(t.name)}" aria-checked="${i === 0}">${esc5(t.name)}</button>`).join("")}</div>
    <label class="sq-gen-n">How many rows <input type="number" id="sp-gn" min="1" max="200000" value="1000"></label><button type="button" class="btn-ink sm" id="sp-gw">Write the INSERT</button>
    <p class="sq-muted">The statement goes into the editor so you can read it first. Values follow a fixed pattern from each row's number, and foreign keys point at rows that exist.</p>`;
  let pick = sp.schema[0].name;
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
  SQL_CONCEPTS,
  SQL_PROBLEMS,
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
