# Pronto Backend

Skeleton for Module 1 of the Pronto mentorship roadmap.

## Prerequisites
- Java 21
- The Docker Compose stack from Module 2 (`docker compose up` in the infra folder) running Postgres+PostGIS on `localhost:5432` and Redis on `localhost:6379`

## Run it

```bash
# generate the Maven wrapper if you don't have one yet
mvn -N io.takari:maven:wrapper

# then, going forward, always use the wrapper (not a global mvn install)
./mvnw spring-boot:run
```

If it boots and you see `Tomcat started on port 8080`, Module 1 is done — you don't need any real endpoints yet.

## What's here
- `pom.xml` — Spring Web, Data JPA, Validation, Security, Postgres driver, H2 (test only), Lombok
- `application.yml` — points at the Module 2 Docker Postgres, `ddl-auto: validate`
- 19 empty packages under `com.pronto.backend`, each with a `package-info.java` describing its responsibility (see Part 3 of the docs for the full reasoning)

## Next
Module 2's actual DDL lives in the docs (Part 5). Run it against the Dockerized Postgres before starting Module 3 (Auth).
