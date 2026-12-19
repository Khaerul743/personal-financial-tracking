# Personal Finance Management System

## 1. Gambaran Umum

**Nama proyek:** Personal Finance Management System\
**Jenis aplikasi:** Aplikasi pengelolaan keuangan pribadi\
**Target pengguna:** Penggunaan pribadi sebagai mahasiswa yang tinggal
di kos\
**Tujuan utama:** Membantu pengguna memahami dan mengelola kondisi
keuangan pribadi melalui pencatatan pemasukan, pengeluaran, pengaturan
anggaran, alokasi dana, serta analisis pola pengeluaran.

Aplikasi ini dikembangkan untuk menjawab kebutuhan pengguna yang merasa
uangnya cepat habis, meskipun pengeluaran harian secara individual
terlihat kecil dan wajar. Sistem diharapkan dapat memberikan visibilitas
mengenai ke mana uang digunakan dan membantu pengguna mengambil
keputusan finansial dengan lebih terencana.

## 2. Identifikasi Masalah

  -----------------------------------------------------------------------
  ID                                  Permasalahan
  ----------------------------------- -----------------------------------
  P-01                                Pengguna belum mengetahui secara
                                      pasti ke mana uang digunakan setiap
                                      hari.

  P-02                                Pengeluaran kecil sering dianggap
                                      tidak signifikan, padahal
                                      akumulasinya dapat menjadi besar.

  P-03                                Pengguna belum memiliki gambaran
                                      yang jelas mengenai kondisi
                                      keuangan bulanan.

  P-04                                Pengguna kesulitan mengevaluasi
                                      kategori pengeluaran yang paling
                                      banyak menghabiskan uang.

  P-05                                Pengguna belum memiliki sistem
                                      terpusat untuk mengelola pemasukan,
                                      pengeluaran, dan tabungan.
  -----------------------------------------------------------------------

## 3. Tujuan Sistem

1.  Memusatkan pencatatan pemasukan dan pengeluaran pribadi.
2.  Membantu pengguna memantau saldo dan kondisi keuangan.
3.  Mengelompokkan pengeluaran berdasarkan kategori dan item yang
    relevan dengan kehidupan sehari-hari anak kos.
4.  Membantu pengguna merencanakan anggaran dan alokasi dana.
5.  Menyediakan laporan untuk mengevaluasi pola pengeluaran dan
    kebiasaan finansial.

## 4. Ruang Lingkup Awal

Sistem dirancang sebagai aplikasi pribadi, bukan aplikasi pengelolaan
keuangan perusahaan atau aplikasi multi-pengguna. Kebutuhan awal
berfokus pada pengelolaan uang yang berasal dari orang tua dan uang saku
magang, serta pengeluaran sehari-hari seperti makanan, kebutuhan kos,
transportasi, pendidikan, dan kebutuhan pribadi lainnya.

Kategori dan item transaksi perlu dapat disesuaikan oleh pengguna agar
struktur aplikasi tetap relevan dengan perubahan kebutuhan.

## 5. User Requirements

### 5.1 Financial Overview

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-01                               Pengguna dapat melihat total saldo
                                      yang dimiliki.

  UR-02                               Pengguna dapat melihat total
                                      pemasukan dalam periode tertentu.

  UR-03                               Pengguna dapat melihat total
                                      pengeluaran dalam periode tertentu.

  UR-04                               Pengguna dapat melihat ringkasan
                                      kondisi keuangan bulanan.

  UR-05                               Pengguna dapat melihat riwayat
                                      perubahan saldo.
  -----------------------------------------------------------------------

### 5.2 Income Management

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-06                               Pengguna dapat mencatat pemasukan.

  UR-07                               Pengguna dapat menentukan sumber
                                      pemasukan.

  UR-08                               Pengguna dapat mengubah dan
                                      menghapus catatan pemasukan.

  UR-09                               Pengguna dapat melihat riwayat
                                      pemasukan berdasarkan periode.
  -----------------------------------------------------------------------

Contoh sumber pemasukan: - Uang dari orang tua. - Uang saku atau stipend
magang. - Pemasukan lainnya.

### 5.3 Expense Management

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-10                               Pengguna dapat mencatat pengeluaran
                                      harian.

  UR-11                               Pengguna dapat menentukan kategori
                                      dan item pengeluaran.

  UR-12                               Pengguna dapat mencatat nominal,
                                      tanggal, dan deskripsi transaksi.

  UR-13                               Pengguna dapat mengubah dan
                                      menghapus catatan pengeluaran.

  UR-14                               Pengguna dapat melihat riwayat
                                      pengeluaran.

  UR-15                               Pengguna dapat mencari dan
                                      memfilter transaksi.
  -----------------------------------------------------------------------

### 5.4 Category Management

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-16                               Pengguna dapat mengelola kategori
                                      pengeluaran.

  UR-17                               Pengguna dapat mengelola item dalam
                                      setiap kategori.

  UR-18                               Pengguna dapat menambahkan kategori
                                      dan item sesuai kebutuhan pribadi.
  -----------------------------------------------------------------------

Contoh struktur kategori dan item:

  -----------------------------------------------------------------------
  Kategori                            Contoh item
  ----------------------------------- -----------------------------------
  Makanan & Minuman                   Warteg, nasi padang, ayam geprek,
                                      mie ayam, kopi, air mineral,
                                      jajanan

  Kebutuhan Kos                       Sabun, sampo, deterjen, tisu,
                                      perlengkapan mandi, perlengkapan
                                      kamar

  Transportasi                        Bensin, parkir, ojek online,
                                      transportasi umum

  Laundry                             Laundry kiloan, setrika

  Pendidikan & Kuliah                 Fotokopi, print, alat tulis, buku,
                                      kebutuhan tugas

  Komunikasi & Digital                Paket internet, pulsa, langganan
                                      aplikasi

  Hiburan & Lifestyle                 Nongkrong, nonton, gym, boxing,
                                      hiburan lainnya

  Lainnya                             Kebutuhan mendadak atau transaksi
                                      yang belum memiliki kategori
  -----------------------------------------------------------------------

Kategori dan item di atas merupakan rancangan awal dan dapat
disesuaikan.

### 5.5 Budget Management

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-19                               Pengguna dapat menentukan anggaran
                                      bulanan.

  UR-20                               Pengguna dapat menentukan anggaran
                                      berdasarkan kategori.

  UR-21                               Pengguna dapat melihat realisasi
                                      penggunaan anggaran.

  UR-22                               Sistem dapat memberikan peringatan
                                      ketika penggunaan anggaran
                                      mendekati atau melewati batas.
  -----------------------------------------------------------------------

### 5.6 Saving & Fund Allocation

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-23                               Pengguna dapat mengalokasikan uang
                                      untuk kebutuhan tertentu.

  UR-24                               Pengguna dapat membuat tujuan
                                      tabungan.

  UR-25                               Pengguna dapat memantau
                                      perkembangan tabungan.

  UR-26                               Pengguna dapat melihat jumlah dana
                                      yang masih tersedia setelah
                                      alokasi.
  -----------------------------------------------------------------------

### 5.7 Financial Analytics

  -----------------------------------------------------------------------
  ID                                  Kebutuhan Pengguna
  ----------------------------------- -----------------------------------
  UR-27                               Pengguna dapat melihat distribusi
                                      pengeluaran berdasarkan kategori.

  UR-28                               Pengguna dapat melihat item yang
                                      paling sering dibeli.

  UR-29                               Pengguna dapat melihat kategori
                                      dengan pengeluaran terbesar.

  UR-30                               Pengguna dapat membandingkan
                                      pengeluaran antarperiode.

  UR-31                               Pengguna dapat melihat tren
                                      pengeluaran harian dan bulanan.
  -----------------------------------------------------------------------

## 6. Rencana Pengembangan Fitur (MVP dan Tahapan)

Fitur dibagi menjadi beberapa tahap agar pengembangan dapat dilakukan
secara bertahap. Pembagian ini merupakan prioritas awal dan dapat
berubah setelah kebutuhan dikonfirmasi.

### Phase 1 --- Core Financial Management

Fokus: membangun fondasi pencatatan dan pemantauan keuangan.

-   Dashboard keuangan.
-   Pencatatan pemasukan.
-   Pencatatan pengeluaran.
-   Pengelolaan kategori dan item.
-   Riwayat transaksi.
-   Pengelolaan dan perhitungan saldo.

### Phase 2 --- Financial Planning

Fokus: membantu pengguna merencanakan penggunaan uang.

-   Pengaturan anggaran bulanan.
-   Anggaran berdasarkan kategori.
-   Alokasi dana.
-   Pengelolaan tabungan dan tujuan tabungan.
-   Peringatan penggunaan anggaran.

### Phase 3 --- Financial Intelligence

Fokus: memberikan pemahaman lebih dalam terhadap kebiasaan finansial.

-   Analisis pola pengeluaran.
-   Perbandingan pengeluaran antarbulan.
-   Identifikasi kategori atau kebiasaan yang berkontribusi terhadap
    pengeluaran tinggi.
-   Rekomendasi pengelolaan keuangan.
-   Financial insights berbasis AI sebagai fitur opsional.

## 7. Rancangan Navigasi Aplikasi

Rancangan navigasi awal:

  Menu               Fungsi
  ------------------ -------------------------------------------------
  Dashboard          Menampilkan ringkasan kondisi keuangan.
  Transactions       Mengelola pemasukan dan pengeluaran.
  Categories         Mengelola kategori dan item transaksi.
  Analytics          Menampilkan analisis dan laporan keuangan.
  Budget & Savings   Mengelola anggaran, alokasi dana, dan tabungan.
  Settings           Mengelola preferensi dan konfigurasi aplikasi.

## 8. Konsep Business Logic Awal

Beberapa konsep perlu dibedakan agar perhitungan keuangan tidak keliru:

-   **Income:** uang yang benar-benar diterima pengguna.
-   **Allocation:** pembagian atau penetapan sebagian dana untuk tujuan
    tertentu.
-   **Expense:** uang yang benar-benar keluar untuk transaksi atau
    pembelian.
-   **Saving:** dana yang disisihkan dan belum digunakan.

Memindahkan uang dari saldo utama ke tabungan atau rekening lain tidak
otomatis berarti uang tersebut telah dibelanjakan. Sistem perlu
membedakan perpindahan dana antar tempat penyimpanan dari transaksi
pengeluaran.

## 9. Keputusan Validasi Kebutuhan (Finalisasi Tahap 1)

Pertanyaan terbuka telah dikonfirmasi dan disepakati sebagai dasar pengembangan:

### 9.1 Pengelolaan Saldo dan Metode Pembayaran

-   **Saldo gabungan (Single Balance):** Sistem menggunakan satu total saldo utama agar pencatatan harian tetap cepat dan sederhana.
-   **Metode Pembayaran:** Setiap transaksi pengeluaran (dan opsional pemasukan) mencatat metode pembayaran yang digunakan, sehingga pengguna dapat memonitor total pengeluaran per metode pembayaran.
-   **Daftar awal metode pembayaran:** `GoPay`, `BCA`, `BNI`, dan `BRI` (dapat dikelola/ditambah melalui menu Settings).

### 9.2 Detail Transaksi (Kategori, Item, dan Nama Tempat)

-   Setiap pengeluaran mencatat **Kategori**, **Item**, dan **Nama Tempat / Merchant** secara fleksibel (pengguna dapat memilih nama tempat yang sudah ada atau menambahkan nama tempat baru langsung saat input).
-   Sistem menyediakan visualisasi/chart pengeluaran berdasarkan nama tempat agar pengguna mendapat insight tempat mana yang paling sering atau paling banyak menghabiskan uang.

### 9.3 Periode Keuangan (Siklus Anggaran)

-   Secara default mengikuti bulan kalender (tanggal 1), namun pengguna dapat mengatur **tanggal mulai siklus bulanan** di menu **Settings** agar sesuai dengan jadwal kiriman uang bulanan dari orang tua atau stipend magang.

### 9.4 Arsitektur Teknis & Keamanan

-   **Database & ORM:** PostgreSQL (Neon) dengan Prisma ORM untuk mendukung deployment online.
-   **Autentikasi:** Proteksi **PIN** sederhana untuk penggunaan pribadi (single-user).

## 10. Catatan Status Dokumen

Dokumen ini telah divalidasi untuk kebutuhan **Phase 1 (Core Financial Management)** beserta fondasi arsitektur databasenya.

------------------------------------------------------------------------

**Dokumen:** User Requirements (Validated for Phase 1)\
**Proyek:** Personal Finance Management System\
**Versi:** 0.2
