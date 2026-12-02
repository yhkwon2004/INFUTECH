# 서버 컨테이너 (Vercel Container 런타임 · Docker 공용). 빌드 컨텍스트 = server/
FROM gradle:8-jdk21 AS build
WORKDIR /src
COPY build.gradle settings.gradle ./
RUN gradle --no-daemon -q dependencies > /dev/null 2>&1 || true
COPY src src
RUN gradle --no-daemon -q bootJar -x test

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/build/libs/*.jar /app/server.jar
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:MaxRAMPercentage=75 -Dspring.main.lazy-initialization=false"
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "/app/server.jar"]
