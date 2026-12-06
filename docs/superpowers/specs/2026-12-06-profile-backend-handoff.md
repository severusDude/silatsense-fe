# Prompt untuk agent BE: avatar dan validasi SMTP

Tambahkan upload dan hapus foto profil untuk Member/Coach yang sedang login. Gunakan penyimpanan B2 existing, validasi JPEG/PNG/WebP maksimal 2 MiB, dan cegah perubahan foto akun lain. Dokumentasikan endpoint, DTO, akses gambar, dan kode error; perbarui OpenAPI, jalankan tes, lalu buat PR. Pisahkan avatar dari cleanup video latihan. Jangan mengubah production dulu; kirim kontrak ke agent FE agar UI diintegrasikan.

FE sudah mengintegrasikan endpoint recovery existing: `/password-reset/request`, `/password-reset/confirm`, `/email-link/request`, `/email-link/confirm`, `/email-verification/request`, `/email-verification/confirm` di bawah `/api/v1/auth`.

Halaman penerima mengikuti format email BE existing: `/reset-password#reset:TOKEN`, `/confirm-email#link:TOKEN`, `/confirm-email#verify:TOKEN`. Login inline menjaga fragment; konfirmasi dilakukan saat submit. Reset/link yang sukses membersihkan cookie FE sesuai invalidasi BE; verify mempertahankan login.

Verifikasi SMTP production dengan kotak masuk uji yang dikuasai pemilik. Pemeriksaan FE menggunakan identifier yang tidak terdaftar memperoleh HTTP 202; ini belum membuktikan pengiriman email berhasil. Pastikan FRONTEND_ORIGIN menuju domain FE production, link sampai, token expired/used ditolak, dan password/email perubahan terkonfirmasi bekerja tanpa mencetak token, password, atau kredensial ke chat/log. Jangan meminta pengguna membagikan secret di chat.
