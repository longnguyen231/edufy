FROM node:20-bullseye-slim
WORKDIR /frontend

RUN apt-get update \
&& apt-get install -y --no-install-recommends \
  libcairo2 \
  libpango-1.0-0 \
  libjpeg62-turbo \
  libgif7 \
  librsvg2-2 \
&& rm -rf /var/lib/apt/lists/*

# copy artfacts đã build sẵn
COPY .next/standalone ./
COPY .next/static ./.next/static
COPY public ./public
COPY package*.json ./

EXPOSE 3000
CMD ["node", "server.js"]