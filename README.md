# Pencarian Katalog Film berdasarkan Judul dengan Linear Search (Iteratif) vs Binary Search (Rekursif)

> Tugas Besar Analisis Kompleksitas Algoritma · Kelas SS1SE-08-REG-01 · Gasal 2025/2026  
> Nomor studi kasus (Bank Soal): 5. Pencarian Katalog Film (`Linear Search` vs `Binary Search`)

## 1. Judul
Pencarian Katalog Film berdasarkan Judul dengan Linear Search (Iteratif) vs Binary Search (Rekursif)

## 2. Anggota Kelompok

## 2. Anggota Kelompok

| NIM | Nama Lengkap | Kontribusi |
| --- | --- | --- |
| 108082500022 | Ferdinan Hoyono | Modul `benchmark.js`, pengujian empiris & ekspor CSV, serta Bab IV dan Lampiran B |
| 108082500028 | Keren Samuel Saapang | Arsitektur modular, `searchStrategy.js`, `mergeSort.js`, `app.js`, serta Bab I, III (3.2–3.3), V (5.3), & penyelarasan dokumen |
| 108082500002 | Riyan Dwi Cahyadi | Modul grafik `chart.js`, diagram UML/alur, *screenshot* demo, serta Bab V (5.1–5.2), VI, & Lampiran A dan C |
| 108082530004 | Syahril Farhan Shah | Parser CSV (`csvParser.js`), validasi dataset, antarmuka (`index.html`, `styles.css`), serta Bab II, III (3.1 & 3.4), & Daftar Pustaka |

## 3. Deskripsi Studi Kasus
Kami membangun aplikasi berbasis web (*HTML, CSS, dan JavaScript murni*) yang mensimulasikan fitur pencarian judul film pada katalog layanan *streaming* menggunakan **The Movies Dataset** (`movies_metadata.csv`, dengan 45.460 film valid). Aplikasi ini mengimplementasikan algoritma **Linear Search (Iteratif)** dan **Binary Search (Rekursif)** secara manual menggunakan arsitektur **Strategy Pattern** (`SearchStrategy` & `MovieSearchContext`), dilengkapi **Merge Sort manual** sebagai tahap *preprocessing* pengurutan data tanpa fungsi `sort()`, `find()`, atau `indexOf()` bawaan.

> **User Story:** *"Sebagai pengguna aplikasi streaming, saya ingin mencari film berdasarkan `title` dari 45.000 film, sehingga saya bisa memastikan film yang dicari tersedia di katalog."*

Melalui antarmuka aplikasi, pengguna dapat mengunggah file `movies_metadata.csv` (diparsing mandiri sesuai standar RFC 4180 untuk mengekstrak `title`, `genres`, dan `popularity`), mencari judul film secara interaktif, memilih variasi ukuran masukan ($n$), menjalankan *benchmark* otomatis pada skenario **Best Case**, **Average Case**, dan **Worst Case**, serta mengunduh tabel hasil (CSV) dan grafik perbandingan waktu eksekusi (PNG).

## 4. Deskripsi Dua Algoritma

### 4.1 Versi Iteratif (`LinearSearchStrategy`)
*Linear Search* memindai array film secara berurutan dari indeks awal (`0`) hingga indeks terakhir (`n - 1`) tanpa mensyaratkan data terurut. Pencarian dilakukan secara *exact match* dan *case-insensitive* menggunakan fungsi normalisasi `normalizeSearchKey()` (`trim().toLowerCase()`). Setiap iterasi menaikkan penghitung langkah (`comparisons`), lalu langsung berhenti begitu judul ditemukan atau mengembalikan `-1` jika seluruh elemen telah diperiksa.

```javascript
class LinearSearchStrategy extends SearchStrategy {
  constructor() {
    super("Linear Search (Iteratif)", "linear", false);
  }

  search(movies, targetTitle) {
    const startTime = performance.now();
    const normalizedTarget = normalizeSearchKey(targetTitle);

    if (!Array.isArray(movies) || movies.length === 0 || !normalizedTarget) {
      return {
        found: false, movie: null, index: -1, comparisons: 0,
        timeMs: performance.now() - startTime,
        algorithmName: this.getName(), algorithmType: this.getType(),
      };
    }

    let comparisons = 0;

    for (let i = 0; i < movies.length; i++) {
      comparisons++;
      const currentTitle = normalizeSearchKey(movies[i].title);

      if (currentTitle === normalizedTarget) {
        return {
          found: true, movie: movies[i], index: i, comparisons,
          timeMs: performance.now() - startTime,
          algorithmName: this.getName(), algorithmType: this.getType(),
        };
      }
    }

    return {
      found: false, movie: null, index: -1, comparisons,
      timeMs: performance.now() - startTime,
      algorithmName: this.getName(), algorithmType: this.getType(),
    };
  }
}
```

### 4.2 Versi Rekursif (`BinarySearchStrategy`)
*Binary Search* menggunakan pendekatan *Divide and Conquer* pada salinan katalog yang sudah diurutkan menaik (A–Z) berdasarkan `title` oleh **Merge Sort manual** (`js/mergeSort.js`). Pada setiap pemanggilan, algoritma menghitung titik tengah `mid = low + Math.floor((high - low) / 2)` untuk menghindari risiko *integer overflow*, lalu membandingkannya dengan target.

* **Base Case:**
  1. `low > high`: Ruang pencarian habis dan judul tidak ditemukan (mengembalikan `-1`).
  2. `midTitle === normalizedTarget`: Judul ditemukan tepat pada indeks `mid` (mengembalikan `mid`).
* **Recursive Case:**
  1. Jika `midTitle > normalizedTarget`, panggil `_recursiveSearch` pada paruh kiri `[low, mid - 1]`.
  2. Jika `midTitle < normalizedTarget`, panggil `_recursiveSearch` pada paruh kanan `[mid + 1, high]`.

```javascript
class BinarySearchStrategy extends SearchStrategy {
  constructor() {
    super("Binary Search (Rekursif)", "binary", true);
  }

  _recursiveSearch(movies, normalizedTarget, low, high, state) {
    if (low > high) {
      return -1; // Base case 1: ruang pencarian habis
    }

    const mid = low + Math.floor((high - low) / 2);
    const midTitle = normalizeSearchKey(movies[mid].title);
    state.comparisons++;

    if (midTitle === normalizedTarget) {
      return mid; // Base case 2: judul ditemukan
    }

    if (midTitle > normalizedTarget) {
      // Recursive case: cari di paruh kiri
      return this._recursiveSearch(movies, normalizedTarget, low, mid - 1, state);
    }

    // Recursive case: cari di paruh kanan
    return this._recursiveSearch(movies, normalizedTarget, mid + 1, high, state);
  }
}
```

### 4.3 Alasan Pemilihan
*Linear Search* (iteratif) dipilih sebagai *baseline* karena kesederhanaannya, kebutuhan ruang konstan $O(1)$, dan kemampuannya langsung berjalan pada data mentah tanpa biaya pengurutan awal. Sebaliknya, *Binary Search* (rekursif) dipilih karena karakteristik katalog layanan *streaming* berskala besar (~45.460 film) yang bersifat *read-heavy* (data jarang berubah, tetapi dicari berulang kali). Dengan mengurutkan data sekali di awal menggunakan *Merge Sort* manual ( $O(n \log n)$ ), seluruh pencarian berikutnya dapat berjalan dalam $O(\log n)$. Penerapan **Strategy Pattern** (`SearchStrategy` & `MovieSearchContext`) memastikan kedua algoritma dapat ditukar secara dinamis tanpa mengubah kode pemanggil di `app.js` maupun `benchmark.js`.

## 5. Cara Menjalankan Aplikasi
Aplikasi ini dibangun dengan HTML, CSS, dan JavaScript murni tanpa memerlukan instalasi *dependency* atau proses *build*.

```bash
# 1. Clone repositori
git clone https://github.com/ferdinanajah8-design/TUBES-Analisis-Kompleksitas-Algoritma.git
cd TUBES-Analisis-Kompleksitas-Algoritma

# 2. Unduh dataset movies_metadata.csv dari The Movies Dataset (Kaggle)
# 3. Buka index.html langsung di browser, atau jalankan lewat ekstensi Live Server di VS Code
```

**Struktur Direktori:**
```text
TUBES-Analisis-Kompleksitas-Algoritma/
├── index.html
├── readme.md                  # Dokumentasi proyek
├── styles.css
├── js/
│   ├── app.js                 # Pengendali antarmuka (DOM) & integrasi modul
│   ├── benchmark.js           # Modul sampling deterministik & eksperimen Best/Average/Worst
│   ├── chart.js               # Renderer grafik <canvas> 2x HiDPI & ekspor PNG
│   ├── csvParser.js           # Parser CSV mandiri RFC 4180 (title, genres, popularity)
│   ├── mergeSort.js           # Implementasi Merge Sort manual (non-destruktif & stabil)
│   └── searchStrategy.js      # Kontrak Strategy Pattern, Linear Search, & Binary Search
└── screenshots/               # Folder gambar untuk dokumentasi README
    ├── grafik-running-time.png
    ├── hasil-binary-search.png
    ├── hasil-pengukuran.png
    └── tampilan-utama.png
```

**Langkah Penggunaan:**
1. Pada bagian **1. Sumber Dataset Film**, klik input file lalu pilih `movies_metadata.csv`. Aplikasi akan otomatis mem-parsing data dan menjalankan *Merge Sort* awal.
2. Pada bagian **2. Pencarian Katalog Film**, masukkan judul film (atau klik **Acak Judul**), pilih mode algoritma pada *dropdown*, lalu klik **Cari Film**.
3. Pada bagian **3. Pengujian Empiris**, pilih preset ukuran data (*Standar TUBES* atau *Standar + Skala Besar*) dan jumlah pengulangan, lalu klik **Jalankan Benchmark**. Gunakan tab **Best / Average / Worst Case** serta tombol **Unduh Tabel (CSV)** dan **Unduh Grafik (PNG)**.

## 6. Screenshot Aplikasi
Simpan gambar hasil tangkapan layar di folder `screenshots/`, lalu tampilkan:

![Tampilan utama dan Linear Search](screenshots/tampilan-utama.png)
![Hasil pencarian Binary Search](screenshots/hasil-binary-search.png)
![Hasil pengukuran benchmark](screenshots/hasil-pengukuran.png)

## 7. Grafik Perbandingan Running Time
![Grafik running time](screenshots/grafik-running-time.png)

**Rekapitulasi Hasil Pengujian — Worst Case (Preset Standar TUBES):**

| $n$ (ukuran masukan) | Merge Sort (ms) | Linear Iteratif (ms) | Langkah Linear | Binary Rekursif (ms) | Langkah Binary |
| --- | --- | --- | --- | --- | --- |
| 100 | 0.0133 | 0.003250 | 100 | 0.000450 | 7 |
| 200 | 0.0133 | 0.006000 | 200 | 0.000550 | 8 |
| 400 | 0.0333 | 0.012600 | 400 | 0.000625 | 9 |
| 600 | 0.1000 | 0.018000 | 600 | 0.000575 | 10 |
| 800 | 0.2375 | 0.023100 | 800 | 0.000575 | 10 |
| 1000 | 0.3750 | 0.028900 | 1000 | 0.000600 | 10 |

**Metode Pengukuran:**
* **Fungsi Timer:** Menggunakan `performance.now()` di dalam *browser* dengan fase *warm-up* (`Math.min(30, repeatCount)`) sebelum pengukuran dimulai agar optimasi JIT *JavaScript engine* stabil.
* **Sampling Deterministik:** Menggunakan PRNG **Mulberry32** (`seed = 2026 + n`) dengan *Fisher-Yates partial shuffle* (untuk $n < \text{total}$) agar eksperimen bersifat *reproducible*.
* **Pengulangan:** Menggunakan pengulangan dasar **2.000x** untuk *Linear Search* (*Average/Worst Case* pada $n \le 1.000$), serta ditingkatkan **4x** (**8.000x**) untuk *Binary Search* dan *Best Case* demi meredam batas resolusi timer browser.
* **Isolasi Pengukuran:** Waktu yang dicatat **hanya mencakup eksekusi algoritma pencarian murni** (`context.executeSearch()`), tidak termasuk proses *parsing* CSV, *sampling*, maupun *rendering* DOM/grafik.

## 8. Tabel Kelas Kompleksitas

| Versi / Algoritma | Relasi / Hitungan | Best Case | Worst Case | Average Case | Kelas (Waktu) | Ruang |
| --- | --- | --- | --- | --- | --- | --- |
| Linear Search (Iteratif) | $T(n) = \sum_{i=0}^{n-1} c$ | $O(1)$ | $O(n)$ | $O(n)$ | $O(n)$ | $O(1)$ |
| Binary Search (Rekursif) | $T(n) = T(n/2) + c$ | $O(1)$ | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ | $O(\log n)$ |
| Merge Sort (Preprocessing) | $T(n) = 2T(n/2) + cn$ | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ |

**Langkah Perhitungan Singkat:**
* **Linear Search (Aturan Penjumlahan):** Perulangan `for` berjalan maksimum $n$ kali dengan biaya perbandingan konstan $c$ pada setiap iterasi:
  $$T(n) = \sum_{i=0}^{n-1} c = c \cdot n \in O(n)$$
* **Binary Search (Metode Substitusi):** Setiap pemanggilan rekursif membelah ruang pencarian menjadi separuh dengan 1 operasi perbandingan ($c$):
  $$T(n) = T(n/2) + c = T(n/4) + 2c = \dots = T(n/2^k) + k \cdot c$$
  Rekursi berhenti saat $n/2^k = 1 \Rightarrow k = \log_2 n$, sehingga:
  $$T(n) = T(1) + c \log_2 n \in O(\log n)$$

## 9. Analisis Perbandingan
* **Kesesuaian Grafik dengan Kelas Kompleksitas:** Bentuk kurva pada grafik `<canvas>` berskala sumbu X proporsional sesuai dengan teori asimtotik. *Linear Search* membentuk garis lurus menanjak ($O(n)$), sedangkan *Binary Search* bergerak sangat landai mendekati datar ($O(\log n)$). Bukti paling konsisten terlihat pada *step counter*: pada *Worst Case* $N = 1.000$, *Linear Search* membutuhkan tepat **1.000 langkah**, sementara *Binary Search* hanya **10 langkah** ($\lfloor \log_2 1000 \rfloor + 1$), menghasilkan penghematan langkah **100x** dan percepatan waktu **50,82x**.
* **Mana yang Lebih Cepat & Kenapa:** Pada data yang sudah terurut, *Binary Search* jauh lebih cepat karena memangkas separuh ruang pencarian di setiap langkah. Meskipun *Binary Search* menanggung sedikit *overhead* pemanggilan *call stack* rekursif dan pola akses memori non-sekuensial (*cache locality* lebih rendah dibanding *Linear Search*), selisih orde pertumbuhan $O(\log n)$ vs $O(n)$ jauh lebih dominan seiring membesarnya $N$.
* **Evaluasi Biaya Sorting (*Amortized Cost*) & Keputusan Arsitektur (Mini ADR):**
  * **Gunakan Linear Search (Iteratif)** jika ukuran data kecil ($N \le 100\text{–}200$), pencarian hanya dilakukan sekali atau di bawah titik impas (*one-off query*), atau data bersifat *write-heavy* (sering berubah sehingga biaya *Merge Sort* ulang $O(n \log n)$ tidak sebanding).
  * **Gunakan Merge Sort + Binary Search (Rekursif)** jika katalog berukuran besar ($N \ge 1.000$ hingga ~45.460 film) dan bersifat *read-heavy*. Pada $N = 1.000$, biaya awal *Merge Sort* (`0.2375 ms`) langsung terbayar setelah melewati titik impas **$k^* = 9$ kali pencarian** (*Worst Case*) atau **$k^* = 18$ kali pencarian** (*Average Case*).

## 10. Referensi
1. Gamma, E., Helm, R., Johnson, R., & Vlissides, J. *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley, 1994.
2. Knuth, D. E. *The Art of Computer Programming, Volume 2: Seminumerical Algorithms*, 3rd ed. Addison-Wesley, 1997.
3. Levitin, A. *Introduction to the Design and Analysis of Algorithms*, 3rd ed. Pearson, 2012.
4. Banik, R. *The Movies Dataset (`movies_metadata.csv`)*. Kaggle. https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset
5. MDN Web Docs. *Performance: now() method & Canvas API*. https://developer.mozilla.org/