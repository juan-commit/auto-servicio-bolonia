CREATE TABLE solicitudes (
  id TEXT PRIMARY KEY NOT NULL,
  created TEXT NOT NULL,
  service TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pendiente',
  confirmedDate TEXT NOT NULL DEFAULT '',
  confirmedTime TEXT NOT NULL DEFAULT '',
  ownerNote TEXT NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 0
);
