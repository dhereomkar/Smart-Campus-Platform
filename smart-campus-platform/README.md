# Smart Campus Platform

Student registration for a smart campus, with a live student ID card preview.

| Part | Folder | Stack | Port |
|---|---|---|---|
| Web app | `campus-web/` | React, Vite | 80 |
| API | `campus-api/` | Java 17, Spring Boot, Maven | 8080 |
| Database | AWS RDS | MariaDB (`student_db`) | 3306 |

## Quick start

1. **Database.** Create a MariaDB database named `student_db` (RDS or local).
2. **API.** Put your database details in `campus-api/src/main/resources/application.properties`, then build and run it. See `campus-api/README.md`.
3. **Web app.** Set `VITE_API_URL` in `campus-web/.env` to the API address, then build and run it. See `campus-web/README.md`.

Or run both with Docker Compose:

```bash
docker compose up --build
```

## Create the database by hand (optional)

The API creates the `students` table by itself. To create it manually:

```sql
CREATE DATABASE student_db;
USE student_db;
CREATE TABLE students (
  id            BIGINT NOT NULL AUTO_INCREMENT,
  name          VARCHAR(255),
  email         VARCHAR(255),
  course        VARCHAR(255),
  student_class VARCHAR(255),
  percentage    DOUBLE,
  branch        VARCHAR(255),
  mobile_number VARCHAR(255),
  PRIMARY KEY (id)
);
```

## Ports to open in the EC2 security group

- 80 for the web app
- 8080 for the API
- 3306 on the RDS security group, from the EC2 instance

## Credits

Built from the EasyCRUD student registration sample by Rohit-1920 (https://github.com/Rohit-1920/EasyCRUD-Updated), with a redesigned front end and renamed structure.
