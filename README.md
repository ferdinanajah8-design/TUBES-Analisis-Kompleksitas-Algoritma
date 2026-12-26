# Pencarian Katalog Film & Benchmark Kompleksitas Algoritma

**Mata Kuliah:** Analisis Kompleksitas Algoritma  
**Nomor Soal (Bank Soal):** `5`

Aplikasi web sederhana untuk mensimulasikan fitur pencarian judul film pada katalog *streaming* (*The Movies Dataset*, dengan 45.460 film valid) sekaligus membandingkan performa empiris **Linear Search (Iteratif)** dan **Binary Search (Rekursif)** menggunakan **Strategy Pattern** dan **Merge Sort Manual**.

> **User Story:**  
> *"Sebagai pengguna aplikasi streaming, saya ingin mencari film berdasarkan title dari 45.000 film, sehingga saya bisa memastikan film yang dicari tersedia di katalog."*

---

## Fitur Utama

1. **Import Dataset Asli — [The Movies Dataset (Kaggle)](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset)**
   * Mem-parsing file `movies_metadata.csv` secara mandiri (*RFC 4180 compliant*, aman terhadap baris baru di dalam tanda kutip).
   * Mengekstrak kolom wajib `title` beserta kolom pendukung `genres` dan `popularity`.
2. **Implementasi Algoritma Mandiri (Tanpa Fungsi Bawaan)**
   * **Linear Search (Iteratif):** Memindai data secara sekuensial tanpa memerlukan data terurut.
   * **Binary Search (Rekursif):** Membagi ruang pencarian menjadi dua pada setiap langkah rekursif.
   * **Merge Sort Manual:** Mengurutkan salinan katalog berdasarkan `title` secara *case-insensitive* sebagai prasyarat *Binary Search*, sekaligus mencatat waktu *sorting* awal.
3. **Arsitektur *Strategy Pattern***
   * Kedua algoritma mengimplementasikan kontrak seragam `SearchStrategy` dan diakses melalui `MovieSearchContext`, sehingga algoritma dapat ditukar secara dinamis lewat *dropdown* tanpa mengubah kode pemanggil.
4. **Pencarian Katalog Interaktif**
   * Menampilkan detail film (`title`, `genres`, `popularity`, indeks data), waktu eksekusi, serta **jumlah langkah/perbandingan** di setiap pencarian.
5. **Benchmark Empiris & Visualisasi Grafik**
   * Pengujian otomatis pada 6 variasi ukuran data standar ($n = 100, 200, 400, 600, 800, 1.000$) serta opsi skala besar hingga seluruh dataset menggunakan metode *sampling* dari data asli.
   * Mendukung 3 skenario pengujian: **Best Case**, **Average Case**, dan **Worst Case**.
   * Grafik perbandingan waktu eksekusi vs. ukuran data berbasis `<canvas>` dengan skala sumbu X proporsional, dilengkapi tombol unduh **CSV** (tabel) dan **PNG** (grafik resolusi tinggi) untuk kebutuhan laporan.

---

## Struktur Direktori

```text
TUBES-Analisis-Kompleksitas-Algoritma/
├── README.md
├── index.html
├── styles.css
├── movies_metadata.csv        # Dataset asli (Diunduh terlebih dahulu melalui link [The Movies Dataset (Kaggle)] )
└── js/
    ├── csvParser.js           # Parser CSV mandiri (ekstraksi title, genres, popularity)
    ├── mergeSort.js           # Implementasi Merge Sort manual (non-destruktif)
    ├── searchStrategy.js      # Kontrak Strategy Pattern, Linear Search, & Binary Search
    ├── benchmark.js           # Modul sampling & eksperimen Best/Average/Worst Case
    ├── chart.js               # Renderer grafik <canvas> proporsional & ekspor PNG
    └── app.js                 # Pengendali antarmuka (DOM) & integrasi modul
```

---

## Cara Menjalankan Aplikasi

Aplikasi ini dibangun dengan HTML, CSS, dan JavaScript murni tanpa memerlukan instalasi *dependency* atau proses *build*.

1. **Unduh Dataset:** Pastikan file `movies_metadata.csv` dari [The Movies Dataset (Kaggle)](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset) tersedia di perangkat Anda.
2. **Buka Aplikasi:**
   * Buka langsung file `index.html` melalui browser, **atau**
   * Jalankan melalui *local server* seperti ekstensi **Live Server** di VS Code.
3. **Muat Dataset:** Klik input file pada bagian **1. Sumber Dataset Film** dan pilih `movies_metadata.csv`. Aplikasi akan otomatis mem-parsing data dan menjalankan *Merge Sort* awal.
4. **Uji Pencarian Katalog:** Masukkan judul film (atau klik **Acak Judul**), pilih mode algoritma pada *dropdown*, lalu klik **Cari Film** untuk melihat hasil beserta jumlah langkah perbandingannya.
5. **Jalankan Benchmark:** Pilih preset ukuran data dan jumlah pengulangan pada bagian **3. Pengujian Empiris**, lalu klik **Jalankan Benchmark**. Gunakan tab **Best / Average / Worst Case** serta tombol **Unduh Tabel (CSV)** dan **Unduh Grafik (PNG)** untuk keperluan laporan.

---

## Ringkasan Kompleksitas Algoritma

| Algoritma | Best Case | Average Case | Worst Case | Kompleksitas Ruang | Prasyarat Data |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Linear Search (Iteratif)** | $O(1)$ | $O(n)$ | $O(n)$ | $O(1)$ | Tidak perlu terurut |
| **Binary Search (Rekursif)** | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ *(call stack)* | Wajib terurut berdasarkan `title` |
| **Merge Sort Manual** *(Preprocessing)* | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ *(auxiliary buffer)* | — |

---

## Ringkasan Mini ADR (Architecture Decision Record)

**Konteks:**  
Aplikasi *streaming* mengelola katalog sekitar 45.000 judul film. *Binary Search* menawarkan pencarian $O(\log n)$, tetapi mensyaratkan data terurut yang membutuhkan biaya awal *Merge Sort* sebesar $O(n \log n)$. Sebaliknya, *Linear Search* langsung berjalan tanpa *sorting*, tetapi memerlukan waktu $O(n)$ di setiap pencarian.

**Rekomendasi Keputusan:**
* **Gunakan Linear Search (Iteratif)** apabila:
  * Ukuran data relatif kecil atau pencarian hanya dilakukan satu hingga beberapa kali saja (*one-off query*) pada data yang belum terurut, karena biaya total *sorting* + *Binary Search* ($O(n \log n) + O(\log n)$) lebih mahal dibanding sekali jalan $O(n)$.
  * Data bersifat *write-heavy* (sangat sering ditambah/diubah sehingga biaya pengurutan ulang tidak sebanding dengan frekuensi pencarian).
* **Gunakan Binary Search (Rekursif)** apabila:
  * Sistem bersifat *read-heavy* seperti katalog aplikasi *streaming* nyata (data 45.000 film jarang berubah, tetapi dicari berulang kali oleh banyak pengguna).
  * Biaya *Merge Sort* awal cukup dibayar satu kali (*amortized cost*), sehingga ribuan pencarian berikutnya berjalan jauh lebih efisien pada kompleksitas $O(\log n)$.

**Implikasi Arsitektur:**  
Penerapan **Strategy Pattern** (`SearchStrategy` & `MovieSearchContext`) memastikan sistem tetap modular dan memungkinkan pergantian strategi pencarian secara dinamis tanpa mengubah kode pemanggil.

---

## Anggota Kelompok

* **Ferdinan Hoyono** — 108082500022
* **Keren Samuel Saapang** — 108082500028
* **Syahril Farhan Shah** — 108082530004
* **Riyan Dwi Cahyadi** — 108082500002
