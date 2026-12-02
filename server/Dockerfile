FROM gradle:8-jdk21 AS build
WORKDIR /src
COPY ml/artifacts/model.json ml/artifacts/model.json
COPY server server
RUN cd server && gradle --no-daemon -q bootJar

FROM eclipse-temurin:21-jre
COPY --from=build /src/server/build/libs/*.jar /app/server.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "/app/server.jar"]
