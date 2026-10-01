FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir 'piper-tts[zh]==1.8.0' 'psycopg[binary]==3.2.10'

WORKDIR /app
COPY seeder /app/seeder

CMD ["python", "-m", "seeder", "seed"]
