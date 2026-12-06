# Review seluruh sesi dan penutupan placeholder Coach

Coach dapat membuka setiap sesi dari riwayat terkini maupun riwayat lengkap melalui `/coach/sessions/[sessionId]`. Halaman mengambil sesi tersebut, bukan sesi terbaru atlet. BE tetap memeriksa kepemilikan akses Coach. Sesi tidak ditemukan/tidak berhak menghasilkan 404; kegagalan layanan tidak dialihkan ke sesi lain.

Halaman memuat tanggal, jenis gerakan, ID sesi, evaluasi, rekaman jika media masih tersedia, serta draf/ulasan tersimpan. Sesi completed dengan evaluasi dapat diberi catatan dan keputusan approved/needs_revision. Queued/processing/failed tetap dapat dibuka tetapi belum dapat menerbitkan review. Media yang kedaluwarsa tidak menghalangi review evaluasi yang tersimpan.

Mutation existing tetap memakai version/revision dan idempotency BE. Setelah simpan/publish, halaman sesi, daftar/history atlet, dan ringkasan terkait diinvalidasi agar data dibaca ulang. Form dipisahkan menurut sesi dan versi hasil server. Tidak ada perubahan API, schema DB, environment variable, atau pipeline analisis.

Placeholder yang dihapus dari UI Coach: Lihat semua pada empat pilar, ambang target, target/selisih evaluasi, kehadiran/agregat yang belum tersedia, rapor PDF, dan menu Laporan yang belum memiliki route. Statistik/atribut yang tidak didukung disembunyikan memakai flag ketersediaan existing. Empty state nyata seperti Belum ada sesi tetap tampil.

Validasi: tes session ID dan draft/revision sesi lama, akses ditolak, status pending/failed, invalidasi setelah simpan/publish, tautan kedua daftar riwayat, tidak adanya placeholder, seluruh gates, serta pemeriksaan browser ponsel/desktop. Rilis melalui PR ke development lalu merge commit development → main. Tidak merge atau deploy BE dari tugas ini.
