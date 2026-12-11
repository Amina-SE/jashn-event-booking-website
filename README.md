# ✨ Jashn – Event & Venue Booking Website

Jashn is a full-stack event and venue booking website designed for Pakistani celebrations. It provides a platform where users can explore event venues, check date availability, book venues, manage payments, and organize their celebrations through a personalized dashboard.

From mehndi and barat to walima, nikah, dholki, and birthdays, Jashn brings event planning and venue management together in one place.

## ✨ Key Features

### Venue Discovery

- Browse available event venues.
- Explore venue images, descriptions, facilities, and event types.
- Filter venues according to celebration type, date, guest count, and venue category.
- View venue-specific details and setups.

### Availability & Booking

- Interactive venue availability calendar.
- Lunch and dinner booking slots.
- Four-step booking process.
- Event setup, catering, and additional service selection.
- Dynamic booking price calculation.
- Advance payment and booking confirmation flow.

### User Accounts

- User registration and login.
- Profile management.
- Saved payment card management.
- Session-based authentication.

### Personal Event Dashboard

- View upcoming and previous events.
- Event countdown.
- Booking details and payment information.
- Event planning checklist.
- Guest list management.
- RSVP invitation links.
- Booking history and event updates.

### Additional Features

- Special offers and discounts.
- Venue viewing requests.
- Celebration gallery and video sections.
- Responsive navigation.
- Interactive modals, tabs, and drawers.
- Form validation and user feedback.
- Accessibility features and keyboard navigation.

## 🛠️ Technology Stack

| Technology      | Purpose                                                 |
| --------------- | ------------------------------------------------------- |
| HTML5           | Website structure and semantic elements                 |
| CSS3            | Styling, layouts, animations, and responsive design     |
| Bootstrap 5.3.3 | Responsive grid and interface components                |
| JavaScript      | Dynamic interactions, validation, and application logic |
| PHP             | Server-side processing and API endpoints                |
| PDO             | PHP database connectivity                               |
| MySQL           | Relational database                                     |
| XAMPP           | Local Apache and MySQL development environment          |

## 🏗️ Application Architecture

Jashn follows a client-server architecture.

- **Frontend:** HTML, CSS, Bootstrap, and JavaScript.
- **Backend:** PHP API using PDO.
- **Database:** MySQL database named `jashn_db`.
- **Communication:** JavaScript Fetch API sends JSON requests to the PHP backend.

The `bridge.js` module connects the existing browser-side Store functions with the PHP API. The backend processes requests through `api/index.php`, while `db.php` manages the database connection.

## 📄 Website Pages

The application includes the following pages:

1. Home
2. Venues
3. Venue Details
4. Booking
5. Login
6. Registration
7. Payment
8. Dashboard
9. Profile
10. RSVP

## 🗄️ Database

The project uses MySQL to manage application data, including:

- User accounts
- Venue information
- Bookings
- Saved payment cards
- Payment records
- Guest information

The database structure and initial data are provided through `database/schema.sql`.

## 🚀 Getting Started

### Prerequisites

Install the following:

- XAMPP
- PHP
- MySQL
- A modern web browser

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Amina-SE/jashn-event-booking-website.git
   ```

2. Place the project folder inside XAMPP's `htdocs` directory.

3. Start **Apache** and **MySQL** from the XAMPP Control Panel.

4. Open phpMyAdmin:

   ```text
   http://localhost/phpmyadmin
   ```

5. Import `database/schema.sql` to create the `jashn_db` database and its tables.

6. Configure the local database connection using the provided configuration example. Copy it to `api/config.php` and update the settings according to your local MySQL setup.

7. Open the website:

   ```text
   http://localhost/jashn-event-booking-website/
   ```

## 📁 Project Structure

```text
jashn-event-booking-website/
│
├── index.html
├── venues.html
├── venue.html
├── booking.html
├── login.html
├── register.html
├── payment.html
├── dashboard.html
├── profile.html
├── rsvp.html
│
├── assets/
│   ├── css/
│   ├── js/
│   ├── vendor/
│   ├── fonts/
│   ├── img/
│   └── video/
│
├── api/
│   ├── config.example.php
│   ├── db.php
│   └── index.php
│
├── database/
│   └── schema.sql
│
├── bridge.js
├── .htaccess
├── .gitignore
└── README.md
```

_The structure above represents the documented project organization. Adjust it if your actual files differ._

## 🔒 Configuration & Security

- Database connection settings are maintained in a local configuration file.
- The local `api/config.php` file is excluded from version control.
- A configuration example is provided for setting up the project locally.
- Prepared statements through PDO help protect database queries against SQL injection.
- Password verification and PHP sessions are used for account authentication.

## 🎓 Project Context

**Project:** Jashn – Event & Venue Booking Website  
**Category:** Full-Stack Web Development  
**Database:** MySQL  
**Local Development Environment:** XAMPP

## 👩‍💻 Author

**Amina Batool**  
Software Engineering Student

- GitHub: [Amina-SE](https://github.com/Amina-SE)
- LinkedIn: [Amina Batool](https://www.linkedin.com/in/amina-bytes/)

---

_Designed and developed to simplify event planning and venue booking for Pakistani celebrations._

_Project uploaded to GitHub as part of Git and GitHub practical training_
