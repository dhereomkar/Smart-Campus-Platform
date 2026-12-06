# campus-api

Spring Boot REST API for the Smart Campus platform. Java 17, Maven, MariaDB.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| POST | `/api/register` | Register a student |
| GET | `/api/students` | List all students |
| DELETE | `/api/students/{id}` | Delete a student |

## Configure the database

Edit `src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mariadb://<DB_HOST>:3306/student_db
spring.datasource.username=<DB_USER>
spring.datasource.password=<DB_PASS>
```

The `students` table is created automatically on first start.

## Run with Docker

```bash
docker build . -t campus-api:v1
docker run -d -p 8080:8080 --name campus-api campus-api:v1
docker logs campus-api
```

## Run without Docker

```bash
mvn clean package
java -jar target/campus-api-0.0.1-SNAPSHOT.jar
```

Kubernetes manifests are in `k8s/`.
