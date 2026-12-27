# 정적 파일 1개(dist/index.html)를 제공하는 웹 서버. 빌드 중 npm 접속이 필요 없다.
# 비관리자(uid 101) 계정으로 8080 포트에서 동작한다. 입력 데이터는 서버가 아니라 사용자 브라우저에 저장된다.
FROM nginxinc/nginx-unprivileged:1.30.6-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/index.html /usr/share/nginx/html/index.html
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
