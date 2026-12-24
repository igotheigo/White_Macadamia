# White Macadamia - imagem do servico. Fotos, videos e contas ficam fora dela, em /data.
FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 WM_DATA=/data WM_TZ=America/Fortaleza WM_TAREFAS=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && python -c "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"
COPY app.py ./
COPY static ./static
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8090/healthz',timeout=4)"
# 1 processo (as travas de envio e o limite de tentativas de login ficam em memoria), varias threads
CMD ["gunicorn", "-w", "1", "--threads", "12", "--timeout", "180", "-b", "0.0.0.0:8090", "app:get_app()"]
