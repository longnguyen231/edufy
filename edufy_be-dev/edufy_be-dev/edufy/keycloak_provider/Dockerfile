FROM maven:3.9.9-eclipse-temurin-22 AS builder
WORKDIR /workspace

ARG GITLAB_MAVEN_USERNAME
ARG GITLAB_MAVEN_TOKEN

# Configure Maven credentials for private repositories
RUN mkdir -p /root/.m2 && \
    cat <<EOF >/root/.m2/settings.xml
<settings>
  <servers>
    <server>
      <id>gitlab-maven</id>
      <username>${GITLAB_MAVEN_USERNAME}</username>
      <password>${GITLAB_MAVEN_TOKEN}</password>
    </server>
  </servers>
</settings>
EOF

# Copy the full project so the keycloak_provider module is available
COPY ./ ./

# Build only the keycloak_provider module and its dependencies
RUN mvn -pl keycloak_provider -am package -DskipTests

FROM alpine:3.20
WORKDIR /artifacts

# Keep a stable artifact name for mounting into Keycloak
COPY --from=builder /workspace/keycloak_provider/target/keycloak_provider-*.jar edufy-keycloak-provider.jar

# When the container runs, publish the JAR into the mounted /providers volume
CMD ["sh", "-c", "cp -f /artifacts/edufy-keycloak-provider.jar /providers/edufy-keycloak-provider.jar"]
