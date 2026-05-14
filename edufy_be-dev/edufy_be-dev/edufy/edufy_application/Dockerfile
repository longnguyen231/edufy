FROM openjdk:17.0.1-jdk-slim

RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends libfreetype6 fontconfig tzdata \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*
ENV TZ=Asia/Ho_Chi_Minh

LABEL description="Service for SME Hub application" \
      author="ductrong"

WORKDIR /edufy-application

ARG JAR_FILE=target/*.jar

COPY ${JAR_FILE} edufy-application.jar

EXPOSE 8085

ENTRYPOINT ["java", "-jar", "edufy-application.jar"]







