FROM python:3.11-slim

WORKDIR /app

# 复制源码
COPY . /app/
COPY lotus-common/ /lotus-common/

# 安装 lotus-common 和 lotusnexus
RUN pip install --no-cache-dir /lotus-common /app/ && \
    rm -rf /lotus-common

EXPOSE 8000

CMD ["uvicorn", "lotusnexus.__main__:app", "--host", "0.0.0.0", "--port", "8000"]
