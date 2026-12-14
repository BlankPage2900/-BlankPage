FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
RUN useradd --system --uid 10001 blankpage
COPY *.py *.csv ./
COPY api/*.py ./api/
COPY blankpage_shared/*.py ./blankpage_shared/
RUN install -d -o blankpage -g blankpage /app/data
USER blankpage
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
