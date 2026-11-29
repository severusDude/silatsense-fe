# Undangan anak didik melalui website

Kontrak BE: [PR #6](https://github.com/muhamadrizki005/silatsense-be/pull/6), commit `793b16ad6357cd46b098a8d6dfbcde051bc226fc`; dokumentasi `docs/coach-invitations.md` di repo BE. DTO dan validator FE dihasilkan dari OpenAPI BE.

## Perilaku

- Coach membuka `/coach/members`, membuat kode dengan masa berlaku 7, 14, atau 30 hari, menyalin kode, melihat halaman kode berikutnya, dan mengonfirmasi pencabutan kode. Kode `invalidated` tetap dapat dicabut untuk membebaskan kuota; kode yang tidak tersedia tidak dapat disalin.
- Member membuka `/profil` → **Coach Saya**, memasukkan kode, menekan **Periksa Coach**, lalu mengonfirmasi **Gabung dengan Coach** setelah nama pelatih ditampilkan.
- Kode dinormalisasi menjadi 16 karakter Base32. Preview hanya dikirim saat submit; mengubah kode membatalkan preview. Kode tidak masuk URL, query string, log, atau analytics.
- Member yang sudah terhubung melihat Coach saat ini. `coach_already_assigned` / `transferRequired` mengarahkan ke pengelola; tidak ada perpindahan Coach otomatis.
- Tombol dinonaktifkan saat permintaan berlangsung. Create/accept memakai UUID idempotensi yang dipertahankan untuk payload yang sama ketika respons gagal atau terputus. Tidak ada retry mutation otomatis. Setelah berhasil, hasil respons ditampilkan dan data server disegarkan.
- Expiry, pencabutan, kuota, konflik assignment, sesi berakhir, rate limit, serta kegagalan jaringan ditampilkan sebagai pesan aman. GET undangan yang belum tersedia tidak menjatuhkan halaman daftar atlet.

## Verifikasi

- Tes unit mencakup validasi, normalisasi, kontrak request/response, autentikasi, idempotency header, JSON transport, revalidasi halaman, pencabutan, pagination, domain error, dan jaringan terputus.
- Uji browser Edge memakai komponen sebenarnya dengan action tiruan: buat/retry/cabut, preview/edit/accept/retry, assignment conflict, dan invalidated. `scrollWidth <= innerWidth` lulus pada viewport 320, 390, dan 1280 px. Ini pengujian komponen; belum merupakan uji integrasi BE production.
- Sebelum rilis, ulangi alur nyata dua akun: Coach membuat kode → Member memeriksa dan bergabung → profil Member dan roster Coach menampilkan assignment → cabut kode dan pastikan Member lain ditolak, sementara Member yang sudah bergabung tetap terhubung.

## Koordinasi rilis

1. Agent BE mengoordinasikan backup, migrasi `0009`, serta deployment paket privat terbaru sesuai dokumentasi BE. Source lama hanya menerima revision `0008`; jadwal migrasi dan deployment harus diselaraskan.
2. Verifikasi endpoint undangan BE dan alur nyata dua akun, lalu rilis FE melalui `development` → `main`. Tidak ada environment variable FE baru untuk fitur ini.
3. Jika perlu rollback, nonaktifkan/batalkan rilis UI undangan dan pertahankan assignment serta tabel baru; jangan melakukan downgrade database untuk rollback FE.

Implementasi FE ini tidak mengubah database, kode BE, deployment production, atau assignment pengguna.
