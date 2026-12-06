# Pemulihan akun dan Profil

Gunakan endpoint recovery BE existing: request/confirm password reset (publik), email-link dan email-verification (bearer + reauthentication). Reset berlaku hanya bagi akun dengan email terverifikasi. Respons request bersifat umum untuk mencegah pencarian akun; jangan mengklaim email pasti terkirim. SMTP production perlu diuji oleh pemilik/agent BE dengan kotak masuk uji yang dikuasai.

Tautan email existing memakai `/reset-password#reset:TOKEN` atau `/confirm-email#link:TOKEN` / `#verify:TOKEN`. FE membaca fragment hanya di client, tidak di query/server render, dan mengirim token lewat POST saat pengguna mengonfirmasi. Tidak ada konsumsi token otomatis saat membuka email. Jika perlu login, login inline mempertahankan fragment. Token dibuang dari URL setelah sukses. Halaman diberi noindex/no-referrer. Token/password tidak dicetak, disimpan di localStorage atau dipasang pada link signin.

Reset dan email-link yang berhasil membersihkan cookie login yang sudah dicabut BE; verifikasi email existing mempertahankan login. Semua input divalidasi di Server Action, tanpa retry mutation otomatis. Tampilkan token invalid/expired/used, password mismatch, password unchanged, reauthentication, mail unavailable, dan rate limit dengan pesan aman.

Profil Member/Coach mendapat status email, permintaan verifikasi, dan penggantian email yang baru berlaku setelah konfirmasi. Biodata serta ubah kata sandi existing dipertahankan. Hapus statistik Coming soon dan tombol avatar palsu. Avatar memakai inisial sampai BE menyediakan kontrak foto profil. Kamera Profil membaca perangkat asli lewat hook kamera existing, memakai key preferensi halaman latihan yang sama, dan menghentikan stream setelah pemeriksaan; tidak meminta izin saat mount.

Foto profil merupakan dependensi BE yang terpisah: endpoint/DTO upload-hapus belum ada; prompt handoff disampaikan kepada pengguna. Jangan membuat penyimpanan avatar lokal yang seolah-olah tersimpan pada akun. Tidak mengubah BE/database/SMTP production dari task FE ini.

Validasi: request/confirm transport dan body-only token, session cleanup, token-purpose, rate limit/error, flow browser dengan action tiruan (including login inline dan fragment), privacy kamera, responsive layout, serta gates penuh. Pengujian ini tidak mengubah kata sandi pengguna production atau mengirim email ke pihak lain.
