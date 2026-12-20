/**
 * Modul Strategy Pattern untuk Algoritma Pencarian Film
 *
 * Mendefinisikan kontrak/interface seragam (`SearchStrategy`) beserta dua
 * implementasi konkret yang dibuat secara mandiri (tanpa fungsi pencarian bawaan):
 * 1. LinearSearchStrategy (Iteratif) — O(1) best, O(n) average & worst
 * 2. BinarySearchStrategy (Rekursif) — O(1) best, O(log n) average & worst
 *
 * Keduanya diakses melalui kelas pemanggil `MovieSearchContext` agar algoritma
 * dapat ditukar secara dinamis tanpa mengubah kode pemanggil.
 */

/**
 * Helper normalisasi judul yang selaras dengan MergeSort.normalizeTitle
 * agar aturan perbandingan pada pengurutan dan pencarian 100% konsisten.
 *
 * @param {string} value
 * @returns {string}
 */
function normalizeSearchKey(value) {
  if (typeof MergeSort !== "undefined" && typeof MergeSort.normalizeTitle === "function") {
    return MergeSort.normalizeTitle(value);
  }
  if (value === undefined || value === null) {
    return "";
  }
  return String(value).trim().toLowerCase();
}

/**
 * Kontrak / Abstract Base Class (Interface) untuk semua strategi pencarian film.
 * Setiap kelas turunan wajib mengimplementasikan method `search(movies, targetTitle)`.
 */
class SearchStrategy {
  constructor(name, type, requiresSorted = false) {
    if (new.target === SearchStrategy) {
      throw new Error(
        "SearchStrategy adalah kontrak/kelas abstrak dan tidak dapat diinstansiasi langsung."
      );
    }
    this.name = name;
    this.type = type;
    this.requiresSorted = requiresSorted;
  }

  /**
   * Nama algoritma untuk ditampilkan pada antarmuka & laporan.
   * @returns {string}
   */
  getName() {
    return this.name;
  }

  /**
   * Identifier singkat algoritma ("linear" atau "binary").
   * @returns {string}
   */
  getType() {
    return this.type;
  }

  /**
   * Menandakan apakah strategi membutuhkan data terurut berdasarkan `title`.
   * @returns {boolean}
   */
  requiresSortedData() {
    return this.requiresSorted;
  }

  /**
   * Kontrak utama pencarian film berdasarkan judul.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} movies
   * @param {string} targetTitle
   * @returns {{
   *   found: boolean,
   *   movie: {title: string, genres: string, popularity: number|null}|null,
   *   index: number,
   *   comparisons: number,
   *   timeMs: number,
   *   algorithmName: string,
   *   algorithmType: string
   * }}
   */
  search(movies, targetTitle) {
    throw new Error("Method search(movies, targetTitle) wajib diimplementasikan oleh subclass.");
  }
}

/**
 * Implementasi Strategi 1: Linear Search (Iteratif)
 *
 * Memindai array film satu per satu dari indeks 0 hingga n-1 sampai judul
 * ditemukan atau seluruh elemen selesai diperiksa. Tidak memerlukan data terurut.
 */
class LinearSearchStrategy extends SearchStrategy {
  constructor() {
    super("Linear Search (Iteratif)", "linear", false);
  }

  search(movies, targetTitle) {
    const startTime = performance.now();
    const normalizedTarget = normalizeSearchKey(targetTitle);

    if (!Array.isArray(movies) || movies.length === 0 || !normalizedTarget) {
      return {
        found: false,
        movie: null,
        index: -1,
        comparisons: 0,
        timeMs: performance.now() - startTime,
        algorithmName: this.getName(),
        algorithmType: this.getType(),
      };
    }

    let comparisons = 0;

    for (let i = 0; i < movies.length; i++) {
      comparisons++;
      const currentTitle = normalizeSearchKey(movies[i].title);

      if (currentTitle === normalizedTarget) {
        return {
          found: true,
          movie: movies[i],
          index: i,
          comparisons,
          timeMs: performance.now() - startTime,
          algorithmName: this.getName(),
          algorithmType: this.getType(),
        };
      }
    }

    return {
      found: false,
      movie: null,
      index: -1,
      comparisons,
      timeMs: performance.now() - startTime,
      algorithmName: this.getName(),
      algorithmType: this.getType(),
    };
  }
}

/**
 * Implementasi Strategi 2: Binary Search (Rekursif)
 *
 * Memecah ruang pencarian menjadi dua bagian pada setiap pemanggilan rekursif.
 * Prasyarat: array `movies` harus sudah terurut menaik berdasarkan `title`
 * (menggunakan MergeSort.sortByTitle / MergeSort.sortByTitleWithMetrics).
 */
class BinarySearchStrategy extends SearchStrategy {
  constructor() {
    super("Binary Search (Rekursif)", "binary", true);
  }

  /**
   * Fungsi rekursif internal Binary Search.
   * Normalisasi target dilakukan sekali saja sebelum fungsi ini dipanggil
   * agar tidak menimbulkan overhead berulang di tiap level rekursi.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} movies
   * @param {string} normalizedTarget
   * @param {number} low
   * @param {number} high
   * @param {{ comparisons: number }} state
   * @returns {number} Indeks film jika ditemukan, atau -1 jika tidak ditemukan
   */
  _recursiveSearch(movies, normalizedTarget, low, high, state) {
    if (low > high) {
      return -1;
    }

    const mid = low + Math.floor((high - low) / 2);
    const midTitle = normalizeSearchKey(movies[mid].title);

    // Hitung 1 langkah perbandingan tiga-arah (<, =, >) pada elemen tengah
    state.comparisons++;

    if (midTitle === normalizedTarget) {
      return mid;
    }

    if (midTitle > normalizedTarget) {
      return this._recursiveSearch(movies, normalizedTarget, low, mid - 1, state);
    }

    return this._recursiveSearch(movies, normalizedTarget, mid + 1, high, state);
  }

  search(movies, targetTitle) {
    const startTime = performance.now();
    const normalizedTarget = normalizeSearchKey(targetTitle);

    if (!Array.isArray(movies) || movies.length === 0 || !normalizedTarget) {
      return {
        found: false,
        movie: null,
        index: -1,
        comparisons: 0,
        timeMs: performance.now() - startTime,
        algorithmName: this.getName(),
        algorithmType: this.getType(),
      };
    }

    const state = { comparisons: 0 };
    const foundIndex = this._recursiveSearch(
      movies,
      normalizedTarget,
      0,
      movies.length - 1,
      state
    );

    const timeMs = performance.now() - startTime;

    return {
      found: foundIndex !== -1,
      movie: foundIndex !== -1 ? movies[foundIndex] : null,
      index: foundIndex,
      comparisons: state.comparisons,
      timeMs,
      algorithmName: this.getName(),
      algorithmType: this.getType(),
    };
  }
}

/**
 * Context Class pada Strategy Pattern.
 *
 * Kode pemanggil (UI / Benchmark) hanya berinteraksi dengan `MovieSearchContext`
 * tanpa perlu mengetahui detail implementasi Linear Search maupun Binary Search.
 */
class MovieSearchContext {
  /**
   * @param {SearchStrategy} strategy
   */
  constructor(strategy) {
    this.strategy = null;
    if (strategy) {
      this.setStrategy(strategy);
    }
  }

  /**
   * Mengganti algoritma pencarian secara dinamis saat runtime.
   *
   * @param {SearchStrategy} strategy
   */
  setStrategy(strategy) {
    if (!(strategy instanceof SearchStrategy)) {
      throw new Error("Strategi harus merupakan turunan dari SearchStrategy.");
    }
    this.strategy = strategy;
  }

  /**
   * Mengembalikan strategi yang sedang aktif.
   *
   * @returns {SearchStrategy|null}
   */
  getStrategy() {
    return this.strategy;
  }

  /**
   * Menjalankan pencarian melalui kontrak seragam `strategy.search(...)`.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} movies
   * @param {string} targetTitle
   * @returns {object} Hasil pencarian beserta jumlah langkah dan waktu eksekusi
   */
  executeSearch(movies, targetTitle) {
    if (!this.strategy) {
      throw new Error("Belum ada SearchStrategy yang ditetapkan pada MovieSearchContext.");
    }
    return this.strategy.search(movies, targetTitle);
  }
}