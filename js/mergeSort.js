/**
 * Modul Merge Sort Manual (Divide and Conquer)
 *
 * Mengurutkan daftar objek film berdasarkan properti `title` secara menaik (A-Z,
 * case-insensitive) tanpa menggunakan fungsi pengurutan bawaan bahasa pemrograman
 * (seperti Array.prototype.sort).
 *
 * Kompleksitas Waktu: O(n log n) pada Best, Average, maupun Worst Case.
 * Kompleksitas Ruang: O(n) untuk array bantu (auxiliary buffer).
 * Sifat Pengurutan: Stabil (mempertahankan urutan relatif untuk judul yang sama).
 */
const MergeSort = (() => {
  /**
   * Menormalisasi judul film agar perbandingan bersifat konsisten (case-insensitive).
   * Fungsi ini juga dipakai oleh BinarySearchStrategy agar urutan pengurutan
   * dan urutan pencarian 100% identik.
   *
   * @param {string} title
   * @returns {string}
   */
  function normalizeTitle(title) {
    if (title === undefined || title === null) {
      return "";
    }
    return String(title).trim().toLowerCase();
  }

  /**
   * Membandingkan dua judul film secara leksikografis (case-insensitive).
   *
   * @param {string} titleA
   * @param {string} titleB
   * @returns {number} -1 jika titleA < titleB, 0 jika sama, 1 jika titleA > titleB
   */
  function compareTitle(titleA, titleB) {
    const a = normalizeTitle(titleA);
    const b = normalizeTitle(titleB);

    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  }

  /**
   * Menggabungkan dua subarray terurut: arr[left..mid] dan arr[mid+1..right]
   * menggunakan array bantu `aux`.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} arr
   * @param {string[]} keys - Kunci judul yang sudah dinormalisasi (sejajar dengan arr)
   * @param {Array} auxArr - Buffer bantu untuk objek film
   * @param {string[]} auxKeys - Buffer bantu untuk kunci judul
   * @param {number} left
   * @param {number} mid
   * @param {number} right
   * @param {{ comparisons: number }} stats
   */
  function merge(arr, keys, auxArr, auxKeys, left, mid, right, stats) {
    // Salin rentang aktif ke buffer bantu
    for (let idx = left; idx <= right; idx++) {
      auxArr[idx] = arr[idx];
      auxKeys[idx] = keys[idx];
    }

    let i = left;      // Penunjuk subarray kiri (left..mid)
    let j = mid + 1;   // Penunjuk subarray kanan (mid+1..right)
    let k = left;      // Penunjuk posisi tulis pada array utama

    while (i <= mid && j <= right) {
      stats.comparisons++;
      // Tanda <= menjaga kestabilan urutan (stable sort)
      if (auxKeys[i] <= auxKeys[j]) {
        arr[k] = auxArr[i];
        keys[k] = auxKeys[i];
        i++;
      } else {
        arr[k] = auxArr[j];
        keys[k] = auxKeys[j];
        j++;
      }
      k++;
    }

    // Salin sisa elemen dari subarray kiri jika masih ada
    // (Sisa subarray kanan sudah berada pada posisi yang benar)
    while (i <= mid) {
      arr[k] = auxArr[i];
      keys[k] = auxKeys[i];
      i++;
      k++;
    }
  }

  /**
   * Rekursi Divide and Conquer untuk memecah rentang [left..right]
   * hingga ukuran 1 elemen, lalu menggabungkannya kembali secara terurut.
   *
   * @param {Array} arr
   * @param {string[]} keys
   * @param {Array} auxArr
   * @param {string[]} auxKeys
   * @param {number} left
   * @param {number} right
   * @param {{ comparisons: number }} stats
   */
  function mergeSortRecursive(arr, keys, auxArr, auxKeys, left, right, stats) {
    if (left >= right) {
      return;
    }

    const mid = left + Math.floor((right - left) / 2);

    mergeSortRecursive(arr, keys, auxArr, auxKeys, left, mid, stats);
    mergeSortRecursive(arr, keys, auxArr, auxKeys, mid + 1, right, stats);

    // Optimasi ringan: jika elemen terakhir kiri sudah <= elemen pertama kanan,
    // kedua bagian sudah terurut sehingga proses merge bisa dilewati.
    stats.comparisons++;
    if (keys[mid] <= keys[mid + 1]) {
      return;
    }

    merge(arr, keys, auxArr, auxKeys, left, mid, right, stats);
  }

  /**
   * Mengurutkan daftar objek film berdasarkan `title` secara non-destruktif
   * (tidak mengubah array asli) dan mengembalikan metrik eksekusi.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} movies
   * @returns {{ sortedMovies: Array, comparisons: number, timeMs: number }}
   */
  function sortByTitleWithMetrics(movies) {
    if (!Array.isArray(movies) || movies.length === 0) {
      return {
        sortedMovies: [],
        comparisons: 0,
        timeMs: 0,
      };
    }

    const n = movies.length;
    const startTime = performance.now();

    // Salin referensi objek film agar data asli (untuk Linear Search) tidak berubah
    const sortedMovies = new Array(n);
    const keys = new Array(n);

    for (let i = 0; i < n; i++) {
      sortedMovies[i] = movies[i];
      keys[i] = normalizeTitle(movies[i].title);
    }

    const stats = { comparisons: 0 };

    if (n > 1) {
      const auxArr = new Array(n);
      const auxKeys = new Array(n);
      mergeSortRecursive(sortedMovies, keys, auxArr, auxKeys, 0, n - 1, stats);
    }

    const timeMs = performance.now() - startTime;

    return {
      sortedMovies,
      comparisons: stats.comparisons,
      timeMs,
    };
  }

  /**
   * Versi ringkas yang langsung mengembalikan array film terurut berdasarkan `title`.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} movies
   * @returns {Array<{title: string, genres: string, popularity: number|null}>}
   */
  function sortByTitle(movies) {
    return sortByTitleWithMetrics(movies).sortedMovies;
  }

  return {
    normalizeTitle,
    compareTitle,
    sortByTitle,
    sortByTitleWithMetrics,
  };
})();