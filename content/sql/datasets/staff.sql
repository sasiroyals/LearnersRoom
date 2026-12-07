-- Fernway Labs: a fictional company of 30 people. Every name and number here is invented for teaching.
CREATE TABLE departments (
  dept_id       integer PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  budget        numeric(12,2) NOT NULL
);
CREATE TABLE employees (
  emp_id        integer PRIMARY KEY,
  full_name     text NOT NULL,
  dept_id       integer REFERENCES departments(dept_id),
  manager_id    integer REFERENCES employees(emp_id),
  title         text NOT NULL,
  hired_on      date NOT NULL,
  salary        numeric(10,2) NOT NULL,
  bonus         numeric(10,2)
);
CREATE TABLE projects (
  project_id    integer PRIMARY KEY,
  name          text NOT NULL,
  dept_id       integer NOT NULL REFERENCES departments(dept_id),
  starts_on     date NOT NULL,
  ends_on       date
);
CREATE TABLE assignments (
  emp_id        integer NOT NULL REFERENCES employees(emp_id),
  project_id    integer NOT NULL REFERENCES projects(project_id),
  role          text NOT NULL,
  hours_week    integer NOT NULL CHECK (hours_week BETWEEN 1 AND 40),
  PRIMARY KEY (emp_id, project_id)
);
CREATE TABLE salary_history (
  emp_id        integer NOT NULL REFERENCES employees(emp_id),
  changed_on    date NOT NULL,
  salary        numeric(10,2) NOT NULL,
  PRIMARY KEY (emp_id, changed_on)
);

INSERT INTO departments VALUES (1,'Engineering',2400000),(2,'Design',600000),(3,'Sales',900000),(4,'Support',450000),(5,'Research',800000),(6,'Legal',300000);

INSERT INTO employees VALUES
  (1,'Marisol Vega',NULL,NULL,'Chief Executive','2016-02-01',250000,40000),
  (2,'Theo Nakamura',1,1,'VP Engineering','2016-06-15',198000,25000),
  (3,'Wanjiru Kamau',3,1,'VP Sales','2017-01-09',176000,30000),
  (4,'Rafael Duarte',2,1,'Head of Design','2017-09-18',152000,NULL),
  (5,'Signe Aalto',1,2,'Engineering Manager','2018-03-05',164000,12000),
  (6,'Kwame Asante',1,2,'Engineering Manager','2018-11-12',161000,12000),
  (7,'Lena Fischer',1,5,'Senior Engineer','2019-02-25',142000,8000),
  (8,'Omar Farouk',1,5,'Engineer','2021-07-19',118000,NULL),
  (9,'Ying Chen',1,5,'Engineer','2022-01-10',115000,NULL),
  (10,'Pablo Ortega',1,6,'Senior Engineer','2019-08-05',144000,8000),
  (11,'Hana Sato',1,6,'Engineer','2022-05-23',116000,NULL),
  (12,'Ruth Adeyemi',1,6,'Engineer','2023-03-13',112000,NULL),
  (13,'Gustav Berg',2,4,'Senior Designer','2019-04-01',128000,5000),
  (14,'Ananya Rao',2,4,'Designer','2021-10-04',104000,NULL),
  (15,'Mateo Silva',2,4,'Designer','2023-06-26',98000,NULL),
  (16,'Chloe Martin',3,3,'Account Lead','2018-05-14',121000,15000),
  (17,'Idris Bello',3,16,'Account Executive','2020-09-08',89000,11000),
  (18,'Freya Olsen',3,16,'Account Executive','2021-02-15',87000,9000),
  (19,'Sanjay Pillai',3,16,'Account Executive','2024-01-22',82000,NULL),
  (20,'Zara Haddad',4,1,'Head of Support','2018-07-30',109000,4000),
  (21,'Niko Laine',4,20,'Support Specialist','2020-03-02',68000,NULL),
  (22,'Amaka Eze',4,20,'Support Specialist','2022-08-29',66000,NULL),
  (23,'Bea Lindqvist',4,20,'Support Specialist','2024-04-08',64000,NULL),
  (24,'Yusuf Demir',5,1,'Research Lead','2017-11-27',171000,10000),
  (25,'Clara Weiss',5,24,'Research Scientist','2020-01-13',139000,6000),
  (26,'Arjun Mehta',5,24,'Research Scientist','2021-09-20',134000,6000),
  (27,'Tamar Cohen',6,1,'General Counsel','2019-06-03',182000,NULL),
  (28,'Elio Conti',6,27,'Paralegal','2023-01-16',72000,NULL),
  (29,'Mira Petrova',1,5,'Engineer','2025-02-03',114000,NULL),
  (30,'Jonas Weber',NULL,1,'Chief of Staff','2024-09-09',150000,NULL);

INSERT INTO projects VALUES
  (1,'Atlas search',1,'2024-01-08',NULL),(2,'Billing rewrite',1,'2024-04-01','2025-03-28'),(3,'Mobile app 2',1,'2025-01-06',NULL),
  (4,'Brand refresh',2,'2024-09-02','2025-02-14'),(5,'Enterprise push',3,'2025-01-13',NULL),(6,'Help centre',4,'2024-06-03',NULL),
  (7,'Ranking study',5,'2024-03-04',NULL),(8,'Contract templates',6,'2025-04-07',NULL);

INSERT INTO assignments VALUES
  (5,1,'lead',10),(7,1,'engineer',30),(8,1,'engineer',40),(9,2,'engineer',40),(10,2,'lead',20),(11,3,'engineer',40),
  (12,3,'engineer',40),(6,3,'lead',10),(13,4,'lead',30),(14,4,'designer',40),(15,3,'designer',20),(14,3,'designer',10),
  (16,5,'lead',20),(17,5,'seller',40),(18,5,'seller',40),(20,6,'lead',15),(21,6,'writer',20),(22,6,'writer',20),
  (24,7,'lead',10),(25,7,'scientist',40),(26,7,'scientist',30),(26,1,'advisor',10),(27,8,'lead',10),(28,8,'paralegal',30),(29,1,'engineer',40);

-- each person's salary on the day they joined and at every yearly review since, ending at today's salary
INSERT INTO salary_history
SELECT e.emp_id, (e.hired_on + (y * interval '1 year'))::date,
       round(e.salary / power(1.04, n.years - y), -2)
FROM employees e
CROSS JOIN LATERAL (SELECT LEAST(9, extract(year FROM age(date '2025-06-01', e.hired_on))::int) AS years) n
CROSS JOIN LATERAL generate_series(0, n.years) AS y;
