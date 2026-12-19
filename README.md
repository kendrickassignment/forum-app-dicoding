# Forum API

Express 5, Node.js 22, PostgreSQL, Vitest dan Supertest. API mendukung registrasi, autentikasi JWT, thread, komentar, balasan dan like. PUT /threads/:threadId/comments/:commentId/likes memakai Bearer token dan membalik status like pengguna. GET /threads/:threadId mengembalikan likeCount numerik pada setiap komentar.

## Menjalankan API

1. Pasang Node.js 22 dan PostgreSQL. Buat role lokal dan dua database terpisah milik role itu, misalnya forum dan forum_test.
2. Jalankan `npm ci`. Salin .env.example menjadi .env. Sesuaikan semua PG*, DATABASE_URL dan dua kunci yang berbeda, masing-masing dari `openssl rand -hex 32`. Encode karakter khusus password pada URL. Jangan gunakan nilai contoh untuk deployment.
3. Jalankan `npm run migrate up`, lalu `npm start`. Cek `curl http://127.0.0.1:5000/health`.
4. Untuk tes, buat .test.env berisi PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE=forum_test, DATABASE_URL yang menunjuk forum_test dan dua kunci khusus tes. Biarkan HOST, PORT dan ACCESS_TOKEN_AGE kosong agar memakai default. Gunakan shell tanpa variabel database produksi. Tes membersihkan tabel dan membutuhkan nama database berakhiran _test.

```sh
npm run migrate:test -- up
npm run test:coverage
npm run lint
```

CI berjalan pada pull request ke main, dengan PostgreSQL 16 sementara. Semua file aplikasi di src termasuk startup diuji. Ambang statement, branch, function dan line adalah 100%. Pengujian HTTP mencakup thread, komentar, balasan, like dua pengguna, relasi yang salah dan batas per IP.

## Deployment Railway Free

Railway menjalankan Dockerfile dan menangani HTTPS publik. NGINX menerima trafik di PORT, lalu meneruskannya ke Express di 127.0.0.1:5000. Service forum-api memerlukan FORUM_DATABASE_URL yang mengacu ke DATABASE_URL PostgreSQL, ACCESS_TOKEN_KEY dan REFRESH_TOKEN_KEY yang dihasilkan secara independen. Gunakan PORT=10000 untuk target domain. Skrip deploy/start.sh menunggu PostgreSQL menjawab SELECT 1 sebelum migrasi, kemudian menunggu Express menjawab /health sebelum membuka port NGINX.

Push ke main menjalankan tes, lint dan verifikasi container di GitHub Actions. Jika seluruh pemeriksaan lulus, job deploy memperbarui branch production secara fast-forward menggunakan GITHUB_TOKEN. Railway memantau branch production melalui integrasi GitHub di service forum-api, environment forum. Jangan push ke production secara manual. GitHub Actions memeriksa /health melalui HTTPS dan mencocokkan X-Forum-Revision dengan SHA yang diuji. Atur variable repository FORUM_URL ke URL Railway tanpa garis miring akhir. Batasi environment GitHub production ke main.

API publik tersedia di https://forum-api-forum.up.railway.app. Pemeriksaan kesiapan tersedia di https://forum-api-forum.up.railway.app/health. Layanan gratis dapat tidur saat tidak digunakan dan berhenti saat kuota habis.

## Batas akses

NGINX membatasi /threads dan semua subpath-nya dalam satu zona per IP dengan rate=90r/m. Request berikutnya yang datang terlalu cepat mendapat HTTP 429. Beri jeda 1000 ms di Collection Runner saat menjalankan tes fungsional secara berurutan. CI menguji penolakan request yang berdekatan langsung melalui container NGINX.

## Alternatif VPS manual

Contoh berikut memakai satu VPS Linux dengan systemd, SSH port 22, PostgreSQL lokal, NGINX langsung menghadap internet dan satu proses Node. Sesuaikan path biner bila berbeda. Arahkan DNS domain ke IP VPS. Buka 80 dan 443, batasi SSH sesuai kebutuhan runner, dan jangan publikasikan 5000 atau 5432.

1. Pasang Node 22 beserta npm, PostgreSQL, curl, sudo, NGINX dan Certbot. Pastikan /usr/bin/node adalah Node 22. Buat pengguna Linux forum tanpa akses sudo umum. Pasang public key khusus deployment pada authorized_keys pengguna ini. Buat role PostgreSQL beserta database forum. Siapkan /srv/forum milik root, /srv/forum/releases milik forum dan /srv/forum/.env dengan akses baca hanya untuk root dan grup forum (0640). Gunakan HOST=127.0.0.1 dan PORT=5000. Jangan beri pengguna lain keanggotaan grup forum.
2. Dari checkout branch ini, jalankan sebagai administrator server.

```sh
sudo install -d -o root -g root -m 755 /srv/forum
sudo install -d -o forum -g forum -m 750 /srv/forum/releases
sudo install -m 755 deploy/deploy.sh /srv/forum/deploy.sh
sudo install -m 644 deploy/forum-api.service /etc/systemd/system/forum-api.service
sudo systemctl daemon-reload
sudo systemctl enable forum-api
```

Batasi sudo melalui visudo hanya pada perintah restart.

```sh
sudo visudo -f /etc/sudoers.d/forum-api
# forum ALL=(root) NOPASSWD: /usr/bin/systemctl restart forum-api
```

3. Dengan virtual host HTTP awal yang melayani /var/www/html, terbitkan sertifikat. Gunakan domain aktual tanpa skema. deploy/nginx-vps.conf adalah potongan konfigurasi di dalam konteks http.

```sh
DOMAIN=api.example.com
sudo certbot certonly --webroot -w /var/www/html -d "$DOMAIN"
sed "s/FORUM_DOMAIN/$DOMAIN/g" deploy/nginx-vps.conf | sudo tee /etc/nginx/conf.d/forum.conf >/dev/null
sudo nginx -t && sudo systemctl reload nginx
sudo certbot renew --dry-run
```

Aktifkan timer pembaruan Certbot dan reload NGINX setelah sertifikat diperbarui. NGINX mengalihkan HTTP ke HTTPS, menimpa X-Forwarded-For dan menerapkan 90r/m per IP. Express hanya memercayai proxy loopback dan menghitung 90 permintaan dalam 60 detik untuk seluruh kelompok /threads. Kuota aplikasi tersimpan per proses dan direset saat restart. Jika beralih ke banyak proses, gunakan penyimpanan kuota bersama.

Untuk VPS manual, kirim arsip git ke deploy/deploy.sh melalui SSH. Workflow CD proyek ini khusus Railway.

## Sebelum submission

- Periksa Actions untuk run CI gagal dan berhasil serta CD berhasil. Verifikasi `curl -fsS https://DOMAIN/health`.
- Jalankan koleksi resmi Forum API V2 secara berurutan pada database submission bersih, termasuk folder opsional. Gunakan protocol=https, host=domain aktual, port=443. Hindari akun uji lama yang berbenturan dengan data reviewer. Jangan hapus data pengguna aktif.
- Buat arsip dari commit main yang telah dideploy dengan `git archive --format=zip --output=../forum-api.zip HEAD`. Pastikan .env, .test.env, node_modules dan private key tidak ikut. Lampirkan URL repo publik dan URL dasar HTTPS di student notes.
