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

## Menyiapkan server sebelum merge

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

3. Dengan virtual host HTTP awal yang melayani /var/www/html, terbitkan sertifikat. Gunakan domain aktual tanpa skema. nginx.conf adalah potongan konfigurasi di dalam konteks http.

```sh
DOMAIN=api.example.com
sudo certbot certonly --webroot -w /var/www/html -d "$DOMAIN"
sed "s/FORUM_DOMAIN/$DOMAIN/g" nginx.conf | sudo tee /etc/nginx/conf.d/forum.conf >/dev/null
sudo nginx -t && sudo systemctl reload nginx
sudo certbot renew --dry-run
```

Aktifkan timer pembaruan Certbot dan reload NGINX setelah sertifikat diperbarui. NGINX mengalihkan HTTP ke HTTPS, menimpa X-Forwarded-For dan menerapkan 90r/m per IP. Express hanya memercayai proxy loopback dan menghitung 90 permintaan dalam 60 detik untuk seluruh kelompok /threads. Kuota aplikasi tersimpan per proses dan direset saat restart. Jika beralih ke banyak proses, gunakan penyimpanan kuota bersama.

4. Pada GitHub Settings → Environments → production, batasi deployment ke main. Isi variables DEPLOY_HOST (host SSH), DEPLOY_USER (forum), FORUM_DOMAIN (nama DNS saja). Isi secrets DEPLOY_SSH_KEY (private key deployment) dan DEPLOY_KNOWN_HOSTS (baris known_hosts untuk DEPLOY_HOST dengan fingerprint yang sudah dicocokkan melalui konsol VPS).
5. Setelah CI hijau dan server siap, merge PR ke main. Workflow CD memanggil CI, mengirim arsip commit melalui SSH, menginstal dependensi, menjalankan migrasi, mengganti symlink, restart service dan memeriksa HTTPS publik. Jika pemeriksaan lokal gagal, skrip mencoba mengaktifkan rilis sebelumnya. Migrasi database tidak dibatalkan otomatis. Cadangkan database sebelum perubahan skema. Perbarui konfigurasi NGINX, unit systemd dan skrip server secara terpisah saat berkas tersebut berubah.

## Sebelum submission

- Periksa Actions untuk run CI gagal dan berhasil serta CD berhasil. Verifikasi `curl -fsS https://DOMAIN/health`.
- Jalankan koleksi resmi Forum API V2 secara berurutan pada database submission bersih, termasuk folder opsional. Gunakan protocol=https, host=domain aktual, port=443. Hindari akun uji lama yang berbenturan dengan data reviewer. Jangan hapus data pengguna aktif.
- Buat arsip dari commit main yang telah dideploy dengan `git archive --format=zip --output=../forum-api.zip HEAD`. Pastikan .env, .test.env, node_modules dan private key tidak ikut. Lampirkan URL repo publik dan URL dasar HTTPS di student notes.
