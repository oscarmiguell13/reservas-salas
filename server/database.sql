-- Base de dados da app de reservas de salas de estudo
-- Correr no MySQL Workbench

CREATE DATABASE IF NOT EXISTS reservas;
USE reservas;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  floor VARCHAR(20),
  capacity INT NOT NULL,
  equipment VARCHAR(255),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  room_id INT NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status ENUM('active', 'cancelled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  CHECK (end_time > start_time)
);

INSERT INTO rooms (name, floor, capacity, equipment) VALUES
  ('Sala 1.01', 'Piso 1', 4, 'Quadro branco'),
  ('Sala 1.02', 'Piso 1', 6, 'Quadro branco, TV'),
  ('Sala 2.01', 'Piso 2', 8, 'Projetor, Tomadas'),
  ('Sala 2.02', 'Piso 2', 2, 'Tomadas');
