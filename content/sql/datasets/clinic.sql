-- Brightwater Clinic: a fictional outpatient clinic. Every patient, doctor and visit here is invented for teaching;
-- no real person's health information is used.
CREATE TABLE doctors (
  doctor_id     integer PRIMARY KEY,
  full_name     text NOT NULL,
  specialty     text NOT NULL,
  room          text
);
CREATE TABLE patients (
  patient_id    integer PRIMARY KEY,
  full_name     text NOT NULL,
  born_on       date NOT NULL,
  blood_type    text CHECK (blood_type IN ('O+','O-','A+','A-','B+','B-','AB+','AB-')),
  allergies     text[] NOT NULL DEFAULT '{}'
);
CREATE TABLE appointments (
  appt_id       integer PRIMARY KEY,
  patient_id    integer NOT NULL REFERENCES patients(patient_id),
  doctor_id     integer NOT NULL REFERENCES doctors(doctor_id),
  starts_at     timestamp NOT NULL,
  minutes       integer NOT NULL CHECK (minutes IN (15, 30, 45, 60)),
  status        text NOT NULL CHECK (status IN ('booked','attended','no_show','cancelled')),
  UNIQUE (doctor_id, starts_at)
);
CREATE TABLE medicines (
  medicine_id   integer PRIMARY KEY,
  name          text NOT NULL UNIQUE,
  form          text NOT NULL
);
CREATE TABLE prescriptions (
  appt_id       integer NOT NULL REFERENCES appointments(appt_id),
  medicine_id   integer NOT NULL REFERENCES medicines(medicine_id),
  daily_doses   integer NOT NULL CHECK (daily_doses BETWEEN 1 AND 4),
  days          integer NOT NULL CHECK (days > 0),
  PRIMARY KEY (appt_id, medicine_id)
);

INSERT INTO doctors VALUES
  (1,'Dr. Imani Rhodes','General practice','A1'),(2,'Dr. Felix Brandt','General practice','A2'),
  (3,'Dr. Noa Peretz','Cardiology','B4'),(4,'Dr. Samir Khoury','Dermatology','C2'),
  (5,'Dr. Lucia Ferraro','Paediatrics','A5'),(6,'Dr. Owen Price','Physiotherapy',NULL);

INSERT INTO patients VALUES
  (1,'Adele Morrow','1958-03-11','A+','{penicillin}'),(2,'Bilal Shah','1990-07-04','O+','{}'),
  (3,'Corin Hale','2016-12-20','B-','{peanuts}'),(4,'Dana Whitfield','1972-09-28',NULL,'{}'),
  (5,'Emeka Obi','1985-01-15','O-','{latex,penicillin}'),(6,'Fern Ashby','2019-05-09','A-','{}'),
  (7,'Gideon Price','1949-11-30','AB+','{}'),(8,'Hollis Grant','2001-02-17','O+','{ibuprofen}'),
  (9,'Iris Valente','1966-06-06','B+','{}'),(10,'Jory Fenwick','2012-08-23',NULL,'{}'),
  (11,'Keziah Moss','1994-04-01','A+','{}'),(12,'Leif Sandberg','1981-10-14','O+','{shellfish}'),
  (13,'Maren Holt','1977-12-03','A-','{}'),(14,'Nadia Rahimi','2008-03-19','B+','{}'),
  (15,'Otto Kranz','1953-07-27','O-','{aspirin}');

INSERT INTO medicines VALUES (1,'Amoxeline','capsule'),(2,'Dermacalm','cream'),(3,'Cardiolex','tablet'),
  (4,'Painaway','tablet'),(5,'Breathe-Easy','inhaler'),(6,'Kidsfever','syrup'),(7,'Restorin','tablet');

-- 80 appointments over the first 20 weekdays of March 2025, 4 a day
INSERT INTO appointments
SELECT g,
       1 + (g * 7) % 15,
       1 + (g * 5) % 6,
       timestamp '2025-03-03 08:00' + ((g - 1) / 4) * interval '1 day' + ((g - 1) % 4) * interval '90 minutes'
         + (((g - 1) / 20) * 2) * interval '1 day',
       (ARRAY[15, 30, 30, 45, 60])[1 + g % 5],
       CASE WHEN g > 72 THEN 'booked' WHEN g % 9 = 0 THEN 'no_show' WHEN g % 14 = 0 THEN 'cancelled' ELSE 'attended' END
FROM generate_series(1, 80) AS g;

INSERT INTO prescriptions
SELECT a.appt_id, 1 + (a.appt_id * 3 + d.k) % 7, 1 + (a.appt_id + d.k) % 3, 5 + (a.appt_id * 2 + d.k) % 26
FROM appointments a CROSS JOIN (VALUES (0), (1)) AS d(k)
WHERE a.status = 'attended' AND (d.k = 0 OR a.appt_id % 4 = 0) AND a.appt_id % 3 <> 1
ON CONFLICT DO NOTHING;
