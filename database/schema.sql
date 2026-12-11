CREATE DATABASE IF NOT EXISTS jashn_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jashn_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) DEFAULT '',
  city VARCHAR(100) DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS venues (
  id INT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  kind VARCHAR(80) NOT NULL,
  area VARCHAR(160) NOT NULL,
  capacity INT NOT NULL,
  min_guests INT NOT NULL,
  base_price DECIMAL(12,2) NOT NULL,
  weekend_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  rating DECIMAL(2,1) DEFAULT 0,
  review_count INT DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS venue_setups (
  id INT PRIMARY KEY,
  venue_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0,
  image_path VARCHAR(255) DEFAULT NULL,
  description TEXT,
  FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS venue_events (
  venue_id INT NOT NULL,
  event_slug VARCHAR(80) NOT NULL,
  PRIMARY KEY (venue_id,event_slug),
  FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE,
  FOREIGN KEY (event_slug) REFERENCES events(slug) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS menus (
  id INT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  per_head DECIMAL(10,2) NOT NULL DEFAULT 0,
  items TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS services (
  id INT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  description TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  venue_id INT NOT NULL,
  event_slug VARCHAR(80) NOT NULL,
  event_date DATE NOT NULL,
  slot ENUM('lunch','dinner') NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  paid DECIMAL(12,2) NOT NULL DEFAULT 0,
  payload LONGTEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_venue_slot (venue_id,event_date,slot,status),
  INDEX idx_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (venue_id) REFERENCES venues(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cards (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  brand VARCHAR(30) NOT NULL,
  last4 CHAR(4) NOT NULL,
  holder VARCHAR(120) NOT NULL,
  expiry VARCHAR(7) NOT NULL,
  tone VARCHAR(30) DEFAULT 'maroon',
  verified TINYINT(1) DEFAULT 0,
  is_default TINYINT(1) DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(40) NOT NULL DEFAULT 'demo-card',
  card_brand VARCHAR(30) DEFAULT NULL,
  card_last4 CHAR(4) DEFAULT NULL,
  status ENUM('recorded','failed','refunded') DEFAULT 'recorded',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_booking (booking_code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS guests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL,
  guest_number INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  guest_group VARCHAR(100) DEFAULT '',
  party_size INT NOT NULL DEFAULT 1,
  rsvp ENUM('pending','going','maybe','declined') DEFAULT 'pending',
  invite_cancelled TINYINT(1) DEFAULT 0,
  invite_token VARCHAR(100) DEFAULT NULL,
  replied_at DATETIME DEFAULT NULL,
  UNIQUE KEY unique_guest (booking_code,guest_number),
  INDEX idx_token (invite_token)
) ENGINE=InnoDB;

INSERT IGNORE INTO events(slug,name) VALUES
('mehndi','Mehndi'),('barat','Barat'),('walima','Walima'),('nikah','Nikah'),('dholki','Dholki'),('engagement','Engagement'),('birthday','Birthday'),('baby-shower','Baby shower'),('kids-party','Kids party');

INSERT IGNORE INTO venues(id,slug,name,kind,area,capacity,min_guests,base_price,weekend_percent,rating,review_count,description) VALUES
(1,'noor-mahal','Noor Mahal Banquet','Banquet hall','Saddar, Rawalpindi',600,150,150000,20,4.9,128,'Crystal chandeliers, a golden stage and an aisle of roses.'),
(2,'gulmohar-lawn','Gulmohar Lawn','Open lawn','Bahria Town Phase 7, Rawalpindi',800,100,120000,20,4.8,96,'Green lawns, tall trees and long tables under the sky.'),
(3,'the-glasshouse','The Glasshouse','Garden hall','Park Road, Islamabad',350,60,110000,15,4.9,74,'A hall of hanging greenery, glass walls and candlelight.'),
(4,'shamiana-marquee','Shamiana Marquee','Marquee','GT Road, Islamabad',450,80,80000,15,4.6,61,'Draped fabric, fairy lights and a starlit open side.'),
(5,'chandni-terrace','Chandni Terrace','Rooftop','F-7 Markaz, Islamabad',150,20,45000,25,4.7,52,'A rooftop of marigolds and pergola lights.'),
(6,'little-lanterns','Little Lanterns','Party room','Gulberg Greens, Islamabad',80,10,20000,15,4.8,88,'Balloons, bunting and a cake table for every age.');

INSERT IGNORE INTO venue_setups(id,venue_id,name,price,image_path,description) VALUES
(11,1,'Crystal Ivory',0,'assets/img/venues/noor-mahal-1.jpg','White drapes, chandeliers and soft ivory florals'),(12,1,'Royal Gold Stage',35000,'assets/img/venues/noor-mahal-2.jpg','A carved gold stage wrapped in roses'),(13,1,'Red Rose Aisle',28000,'assets/img/venues/noor-mahal-3.jpg','Petal carpet, hanging roses and lanterns'),(14,1,'Floral Corridor',22000,'assets/img/venues/noor-mahal-4.jpg','Pillars of white flowers for the entrance'),
(21,2,'Garden Ceremony',0,'assets/img/venues/gulmohar-1.jpg','Rows of chairs facing a floral stage'),(22,2,'Long-table Feast',20000,'assets/img/venues/gulmohar-2.jpg','Family-style tables in white linen'),(23,2,'Villa Lawn',15000,'assets/img/venues/gulmohar-3.jpg','Tables lined along the old villa'),(24,2,'Petal Aisle',18000,'assets/img/venues/gulmohar-4.jpg','A flower-lined aisle to the nikah arch'),
(31,3,'Hanging Gardens',0,'assets/img/venues/glasshouse-1.jpg','Greenery overhead and round tables below'),(32,3,'Candlelit Banquet',25000,'assets/img/venues/glasshouse-2.jpg','Long tables, tall candles and cream roses'),(33,3,'Balloon Fairytale',18000,'assets/img/venues/glasshouse-3.jpg','A ceiling of pastel balloons'),
(41,4,'Starlit Marquee',0,'assets/img/venues/shamiana-1.jpg','Open sides, string lights and gold chairs'),(42,4,'Draped Classic',15000,'assets/img/venues/shamiana-2.jpg','White draping, chandeliers and florals'),
(51,5,'Pergola Lights',0,'assets/img/venues/chandni-1.jpg','White pergola, chandeliers and greenery'),(52,5,'Marigold Mehndi',15000,'assets/img/venues/chandni-2.jpg','Orange and yellow drapes with floor cushions'),(53,5,'Garden Party',10000,'assets/img/venues/chandni-3.jpg','Picnic tables, balloons and bunting'),
(61,6,'Hearts and Stars',0,'assets/img/venues/lanterns-1.jpg','Foil balloons, fairy lights and bunting'),(62,6,'Pastel Arch',8000,'assets/img/venues/lanterns-2.jpg','A walk-through arch of pastel balloons'),(63,6,'Happy Day Garden',6000,'assets/img/venues/lanterns-3.jpg','Letter balloons and floor cushions'),(64,6,'Grown-up Dinner',9000,'assets/img/venues/lanterns-4.jpg','A long table and number balloons'),(65,6,'Unicorn Dreams',12000,'assets/img/venues/lanterns-5.jpg','Rainbow balloons and a unicorn backdrop');

INSERT IGNORE INTO venue_events(venue_id,event_slug) VALUES
(1,'barat'),(1,'walima'),(1,'nikah'),(1,'engagement'),(1,'mehndi'),
(2,'mehndi'),(2,'nikah'),(2,'barat'),(2,'walima'),(2,'dholki'),(2,'engagement'),
(3,'walima'),(3,'nikah'),(3,'engagement'),(3,'baby-shower'),(3,'birthday'),
(4,'mehndi'),(4,'barat'),(4,'walima'),(4,'nikah'),(4,'engagement'),(4,'dholki'),
(5,'mehndi'),(5,'dholki'),(5,'engagement'),(5,'birthday'),(5,'baby-shower'),
(6,'birthday'),(6,'kids-party'),(6,'baby-shower');

INSERT IGNORE INTO menus(id,name,per_head,items) VALUES
(1,'No catering',0,'Bring your own caterer'),(2,'Classic',1600,'Chicken biryani, chicken qorma, naan, raita, salad, kheer'),(3,'Premium',2300,'Mutton qorma, biryani, BBQ platter, two desserts, green tea'),(4,'Royal',3200,'Live BBQ and karahi stations, mutton pulao, fish, three desserts, kulfi');
INSERT IGNORE INTO services(id,name,price,description) VALUES
(1,'Photography',35000,'Two photographers and an edited album'),(2,'Videography with drone',50000,'Full film, highlights reel and drone shots'),(3,'Dhol and DJ',20000,'Live dhol players and a DJ for four hours'),(4,'Mehndi stage and swings',25000,'Decorated stage, jhoola and marigold strings'),(5,'Fireworks entry',25000,'Cold sparklers for the couple’s entrance'),(6,'Floral entrance',15000,'Fresh flower walkway and arch'),(7,'Valet parking',8000,'Valet team for the whole event'),(8,'Kids corner',10000,'Supervised play area with games');
