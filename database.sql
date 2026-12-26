-- Create the database. utf8mb4 supports all languages
CREATE DATABASE IF NOT EXISTS fresh_corner CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fresh_corner;
-- Importing this file again resets the database
DROP TABLE IF EXISTS cart_items, order_items, orders, products, users;
-- users: accounts. role decides what a user may do, password holds a hash
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY, 
  name VARCHAR(120) NOT NULL, 
  email VARCHAR(190) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL, 
  role ENUM('customer','owner','delivery') NOT NULL, 
  address VARCHAR(255) DEFAULT '', 
  phone VARCHAR(25) DEFAULT ''
);

-- products: the catalog. active = 0 means deleted (old orders stay correct)
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY, 
  name VARCHAR(150) NOT NULL, 
  category VARCHAR(80) NOT NULL, 
  price DECIMAL(10,2) NOT NULL,
  old_price DECIMAL(10,2) NULL, 
  stock INT NOT NULL, 
  image VARCHAR(255) NOT NULL DEFAULT '', 
  offer VARCHAR(120) NULL,
  is_new TINYINT(1) NOT NULL DEFAULT 0, 
  active TINYINT(1) NOT NULL DEFAULT 1
);

-- orders: one row per order. user_id is a foreign key to users
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY, 
  user_id INT NOT NULL, 
  customer_name VARCHAR(120) NOT NULL, 
  phone VARCHAR(25) NOT NULL,
  address VARCHAR(255) NULL, 
  order_method VARCHAR(60) NOT NULL, 
  total DECIMAL(10,2) NOT NULL, 
  status VARCHAR(40) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, 
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- order_items: the products inside each order (one order has many items)
CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY, 
  order_id INT NOT NULL, 
  product_id INT NOT NULL, 
  product_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL, 
  unit_price DECIMAL(10,2) NOT NULL, 
  FOREIGN KEY (order_id) REFERENCES orders(id), 
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- cart_items: each user's saved cart. The primary key allows one row per user and product
CREATE TABLE IF NOT EXISTS cart_items (
  user_id INT NOT NULL, 
  product_id INT NOT NULL, 
  quantity INT NOT NULL,
  PRIMARY KEY (user_id, product_id), 
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Demo accounts for the owner and the delivery person
INSERT INTO users (name,email,password,role) VALUES
 ('Store Owner','owner@freshcorner.com','$2y$10$6HJQioD88InFVcOenzLIKOe.9toYoSpsOaoL3./58czLLganZ9Xyy','owner'),
 ('Delivery Person','delivery@freshcorner.com','$2y$10$B13cX7pZnZ.qbxosO7WMr.z3cktda1TkGhNLIwICkD/Zx5VaqdjSu','delivery');

-- Sample products
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (1,'Fresh Full-Cream Milk (1L)','Dairy & Eggs',40,60,20,'../images/Milk_Almara3i.png','Save 30% - Expiring Soon',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (2,'Strawberry Milk Almarai (200mL)','Dairy & Eggs',15,NULL,53,'../images/StrawberyMilk.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (3,'Whole Wheat Milk Toast Bread','Bakery',54,NULL,33,'../images/RichBakes_Milk Toast Bread.png','New Arrival',1);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (4,'Natural Orange Juice (200mL)','Juices & Drinks',15,NULL,23,'../images/Orange_Juice.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (5,'Natural Mango Juice (200mL)','Juices & Drinks',15,NULL,23,'../images/Mango_Juice.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (6,'Salted Potato Chips','Snacks',20,NULL,30,'../images/Balance_Chips.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (7,'Cheese Puffs','Snacks',10,NULL,12,'../images/Cheetos.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (8,'Potato Chips','Snacks',10,NULL,42,'../images/Tiger_chips.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (9,'El_Malika Elbow pasta (500g)','Pantry',23,NULL,22,'../images/Elbow_pasta.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (10,'El Malika (500g)','Pantry',23,NULL,22,'../images/Qam7h_Elmalka.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (11,'El_Malika SmallRings Pasta (500g)','Pantry',23,NULL,22,'../images/Small_Rings_Pasta.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (12,'El_Malika Vermicelle Pasta (500g)','Pantry',23,NULL,22,'../images/Vermicelle_pasta.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (13,'Hand & Body Soap','Household',33,NULL,18,'../images/Lux_BodySoap.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (14,'Excellent Egyptain rice','Pantry',30,NULL,21,'../images/Rice2.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (15,'Heinz Thousand Island','Pantry',135,NULL,20,'../images/ThousandIsland_Sauce.png','New Arrival',1);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (16,'Tahina Elmizan','Sauces',32,NULL,18,'../images/Elmizan_Tahina.png',NULL,0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (17,'White Vinegar','Sauces',26,NULL,18,'../images/Vineger.png',NULL,0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (18,'Cocktail Juice','Juices & Drinks',15,NULL,30,'../images/Cocktail_Juice.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (19,'Mountain Dew','Juices & Drinks',25,NULL,40,'../images/Mountain_dew.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (20,'Pepsi','Juices & Drinks',40,NULL,30,'../images/Pepsi.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (21,'Pineapple Juice','Juices & Drinks',15,NULL,30,'../images/Pineapple_Juice.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (22,'Schweppes','Juices & Drinks',45,NULL,20,'../images/Schweppes.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (23,'V Cola Pink Lemonade','Juices & Drinks',20,NULL,50,'../images/VCola_PinkLemonade.png','',0);
INSERT INTO products (id,name,category,price,old_price,stock,image,offer,is_new) VALUES (24,'Heinz Tomato Paste','Sauces',30,NULL,20,'../images/Heinz_Salsa.png','20% OFF',0);
