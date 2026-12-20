/**
 * Modul Benchmark & Eksperimen Empiris Pencarian Film
 *
 * Menjalankan pengujian perbandingan Linear Search (Iteratif) vs Binary Search (Rekursif)
 * melalui kontrak Strategy Pattern (`MovieSearchContext`) pada berbagai ukuran data (N)
 * yang diambil dengan metode SAMPLING dari dataset asli The Movies Dataset.
 *
 * Skenario pengujian yang dijalankan otomatis pada setiap ukuran N:
 * 1. Best Case    : Target ditemukan pada perbandingan ke-1 (indeks 0 untuk Linear, indeks mid untuk Binary).
 * 2. Average Case : Rata-rata dari sampel target acak terdistribusi merata pada dataset (seed deterministik).
 * 3. Worst Case   : Target tidak ada di katalog sehingga seluruh ruang pencarian harus diperiksa.
 */
const BenchmarkRunner = (() => {
  const WORST_CASE_TARGET = "ZZZZZZ_FILM_TIDAK_ADA_DI_KATALOG";

  const SCENARIO_META = {
    best: {
      key: "best",
      label: "Best Case",
      description:
        "<strong>Best Case:</strong> Target langsung ditemukan pada langkah perbandingan pertama — indeks ke-0 (awal array) untuk Linear Search O(1), dan elemen tengah (mid) untuk Binary Search O(1).",
    },
    average: {
      key: "average",
      label: "Average Case",
      description:
        "<strong>Average Case:</strong> Pencarian dilakukan terhadap banyak judul film acak yang tersebar merata di seluruh sampel dataset asli — menghasilkan rata-rata sekitar N/2 langkah untuk Linear Search O(n) dan mendekati log₂(N) langkah untuk Binary Search O(log n).",
    },
    worst: {
      key: "worst",
      label: "Worst Case",
      description:
        "<strong>Worst Case:</strong> Judul film target tidak tersedia di katalog, sehingga Linear Search memeriksa seluruh N elemen O(n) dan Binary Search menelusuri hingga kedalaman maksimum ⌊log₂(N)⌋ + 1 O(log n).",
    },
  };

  /**
   * PRNG deterministik (Mulberry32) agar sampling dan pengujian Average Case
   * bersifat reproducible (dapat diulang dengan hasil konsisten untuk laporan).
   *
   * @param {number} seed
   * @returns {function(): number} Angka acak pada rentang [0, 1)
   */
  function createSeededRng(seed) {
    let state = seed >>> 0;
    return function nextRandom() {
      state += 0x6d2b79f5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Mengambil sampel sebanyak N film dari dataset asli.
   * - Jika N <= jumlah data asli: menggunakan Fisher-Yates partial shuffle (sampling tanpa pengembalian).
   * - Jika N > jumlah data asli: menggunakan bootstrap/duplikasi dari dataset asli sesuai ketentuan TUBES.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} movies
   * @param {number} n
   * @param {number} seed
   * @returns {Array}
   */
  function sampleMovies(movies, n, seed = 2026) {
    if (!Array.isArray(movies) || movies.length === 0 || n <= 0) {
      return [];
    }

    const rng = createSeededRng(seed + n);
    const total = movies.length;

    // Jika ukuran uji sama persis dengan seluruh dataset, salin array tanpa mengubah sumber
    if (n === total) {
      return movies.slice();
    }

    // Sampling tanpa pengembalian dari dataset asli
    if (n < total) {
      const pool = movies.slice();
      const sampled = new Array(n);

      for (let i = 0; i < n; i++) {
        const randIdx = i + Math.floor(rng() * (total - i));
        const chosen = pool[randIdx];
        pool[randIdx] = pool[i];
        sampled[i] = chosen;
      }

      return sampled;
    }

    // Bootstrap / duplikasi jika dataset asli lebih kecil dari ukuran N yang diuji
    const bootstrapped = new Array(n);
    for (let i = 0; i < n; i++) {
      const randIdx = Math.floor(rng() * total);
      bootstrapped[i] = movies[randIdx];
    }
    return bootstrapped;
  }

  /**
   * Menentukan daftar ukuran data (N) berdasarkan preset yang dipilih pengguna.
   * - "standard": 6 ukuran wajib pada rentang n = 100 s.d. 1000.
   * - "extended": 6 ukuran wajib ditambah uji skala besar hingga seluruh dataset.
   *
   * @param {string} preset - "standard" atau "extended"
   * @param {number} totalMovies
   * @returns {number[]}
   */
  function getSizesForPreset(preset, totalMovies) {
    const standardSizes = [100, 200, 400, 600, 800, 1000];

    if (preset !== "extended") {
      return standardSizes;
    }

    const extendedCandidates = [100, 200, 400, 600, 800, 1000, 5000, 10000, 20000, totalMovies];
    const uniqueSorted = [];

    for (let i = 0; i < extendedCandidates.length; i++) {
      const val = extendedCandidates[i];
      if (val > 0 && val <= Math.max(totalMovies, 1000)) {
        if (uniqueSorted.indexOf(val) === -1) {
          uniqueSorted.push(val);
        }
      }
    }

    // Urutkan menaik secara manual (Insertion Sort sederhana untuk array kecil <= 10 elemen)
    for (let i = 1; i < uniqueSorted.length; i++) {
      const key = uniqueSorted[i];
      let j = i - 1;
      while (j >= 0 && uniqueSorted[j] > key) {
        uniqueSorted[j + 1] = uniqueSorted[j];
        j--;
      }
      uniqueSorted[j + 1] = key;
    }

    return uniqueSorted;
  }

  /**
   * Mengukur waktu eksekusi rata-rata Merge Sort Manual pada sampel berukuran N.
   * Pada ukuran N kecil (<= 1000), pengurutan diulang beberapa kali untuk meredam
   * noise resolusi timer browser.
   *
   * @param {Array} sample
   * @returns {{ sortedMovies: Array, avgSortMs: number, sortComparisons: number }}
   */
  function measureMergeSort(sample) {
    const n = sample.length;
    const sortRepeats = n <= 400 ? 15 : n <= 1000 ? 8 : n <= 5000 ? 3 : 1;

    // Warm-up singkat untuk stabilitas JIT engine
    let lastResult = MergeSort.sortByTitleWithMetrics(sample);

    let totalTimeMs = 0;
    for (let r = 0; r < sortRepeats; r++) {
      const res = MergeSort.sortByTitleWithMetrics(sample);
      totalTimeMs += res.timeMs;
      lastResult = res;
    }

    return {
      sortedMovies: lastResult.sortedMovies,
      avgSortMs: totalTimeMs / sortRepeats,
      sortComparisons: lastResult.comparisons,
    };
  }

  /**
   * Mengukur rata-rata waktu eksekusi (ms) dan rata-rata jumlah langkah perbandingan
   * untuk sebuah strategi pencarian melalui `MovieSearchContext`.
   *
   * @param {MovieSearchContext} context
   * @param {SearchStrategy} strategy
   * @param {Array} dataset
   * @param {string[]} targets - Satu atau banyak target pencarian (berputar secara siklik)
   * @param {number} repeatCount
   * @returns {{ avgTimeMs: number, avgComparisons: number, repeatsUsed: number }}
   */
  function measureSearchStrategy(context, strategy, dataset, targets, repeatCount) {
    context.setStrategy(strategy);

    const targetLen = targets.length;
    const warmupRuns = Math.min(30, repeatCount);

    // Warm-up agar mesin JS (V8/SpiderMonkey) sudah mengoptimalkan fungsi sebelum diukur
    for (let w = 0; w < warmupRuns; w++) {
      context.executeSearch(dataset, targets[w % targetLen]);
    }

    let totalComparisons = 0;
    const startTime = performance.now();

    for (let r = 0; r < repeatCount; r++) {
      const res = context.executeSearch(dataset, targets[r % targetLen]);
      totalComparisons += res.comparisons;
    }

    const elapsedMs = performance.now() - startTime;

    return {
      avgTimeMs: elapsedMs / repeatCount,
      avgComparisons: totalComparisons / repeatCount,
      repeatsUsed: repeatCount,
    };
  }

  /**
   * Menghitung jumlah pengulangan efektif agar pengukuran tetap akurat pada N kecil
   * tanpa membekukan tab browser saat Linear Search dijalankan pada N sangat besar (mis. 45.000).
   *
   * @param {number} baseRepeat
   * @param {number} n
   * @param {string} algoType - "linear" atau "binary"
   * @param {string} scenarioKey - "best", "average", atau "worst"
   * @returns {number}
   */
  function resolveEffectiveRepeats(baseRepeat, n, algoType, scenarioKey) {
    // Binary Search dan Best Case sangat cepat (O(1) / O(log n)),
    // jadi pengulangan lebih banyak membantu menjaga akurasi timer browser.
    if (algoType === "binary" || scenarioKey === "best") {
      return Math.min(50000, Math.max(baseRepeat, baseRepeat * 4));
    }

    // Untuk Linear Search pada N <= 1000, gunakan tepat sesuai input pengguna.
    if (n <= 1000) {
      return baseRepeat;
    }

    // Untuk Linear Search skala besar (mode extended), batasi total operasi ~2.5 juta
    // agar pengukuran tetap presisi sekaligus tidak memblokir browser.
    const maxOpsBudget = 2500000;
    const scaled = Math.floor(maxOpsBudget / n);
    return Math.max(25, Math.min(baseRepeat, scaled));
  }

  /**
   * Menyiapkan daftar target judul acak untuk skenario Average Case.
   *
   * @param {Array} sample
   * @param {number} count
   * @param {number} seed
   * @returns {string[]}
   */
  function buildAverageCaseTargets(sample, count, seed) {
    const rng = createSeededRng(seed);
    const targets = new Array(count);
    const n = sample.length;

    for (let i = 0; i < count; i++) {
      const idx = Math.floor(rng() * n);
      targets[i] = sample[idx].title;
    }

    return targets;
  }

  /**
   * Memberi jeda satu frame ke browser agar pembaruan teks progres dapat dirender.
   *
   * @returns {Promise<void>}
   */
  function yieldToBrowser() {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  /**
   * Menjalankan seluruh eksperimen (Best, Average, dan Worst Case) untuk semua
   * ukuran data N dalam preset terpilih.
   *
   * @param {Array<{title: string, genres: string, popularity: number|null}>} allMovies
   * @param {{
   *   preset?: "standard" | "extended",
   *   repeat?: number,
   *   onProgress?: function({ currentStep: number, totalSteps: number, n: number }): void
   * }} options
   * @returns {Promise<{
   *   preset: string,
   *   repeat: number,
   *   sizes: number[],
   *   scenarios: { best: Array, average: Array, worst: Array },
   *   timestamp: string
   * }>}
   */
  async function runAllScenarios(allMovies, options = {}) {
    const preset = options.preset || "standard";
    const baseRepeat = Math.max(100, Math.min(50000, parseInt(options.repeat, 10) || 2000));
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;

    const sizes = getSizesForPreset(preset, allMovies.length);
    const linearStrategy = new LinearSearchStrategy();
    const binaryStrategy = new BinarySearchStrategy();
    const searchContext = new MovieSearchContext(linearStrategy);

    const results = {
      best: [],
      average: [],
      worst: [],
    };

    for (let idx = 0; idx < sizes.length; idx++) {
      const n = sizes[idx];

      if (onProgress) {
        onProgress({
          currentStep: idx + 1,
          totalSteps: sizes.length,
          n,
        });
      }

      // Beri waktu browser memperbarui status progres
      await yieldToBrowser();

      // 1. Sampling data asli sesuai ukuran N
      const sample = sampleMovies(allMovies, n, 2026);

      // 2. Ukur biaya Merge Sort Manual untuk menyiapkan data terurut Binary Search
      const sortMetrics = measureMergeSort(sample);
      const sortedSample = sortMetrics.sortedMovies;

      // 3. Siapkan target untuk ketiga skenario kasus
      const bestTargetLinear = [sample[0].title];
      const midIdx = Math.floor((sortedSample.length - 1) / 2);
      const bestTargetBinary = [sortedSample[midIdx].title];

      // 120 target acak yang sama dipakai oleh kedua algoritma untuk Average Case
      const averageTargets = buildAverageCaseTargets(sample, Math.min(120, n), 9001 + n);
      const worstTargets = [WORST_CASE_TARGET];

      // --- Skenario 1: BEST CASE ---
      const bestLinear = measureSearchStrategy(
        searchContext,
        linearStrategy,
        sample,
        bestTargetLinear,
        resolveEffectiveRepeats(baseRepeat, n, "linear", "best")
      );
      const bestBinary = measureSearchStrategy(
        searchContext,
        binaryStrategy,
        sortedSample,
        bestTargetBinary,
        resolveEffectiveRepeats(baseRepeat, n, "binary", "best")
      );

      results.best.push({
        n,
        sortMs: sortMetrics.avgSortMs,
        sortComparisons: sortMetrics.sortComparisons,
        linearMs: bestLinear.avgTimeMs,
        linearComparisons: bestLinear.avgComparisons,
        binaryMs: bestBinary.avgTimeMs,
        binaryComparisons: bestBinary.avgComparisons,
      });

      // --- Skenario 2: AVERAGE CASE ---
      const avgLinear = measureSearchStrategy(
        searchContext,
        linearStrategy,
        sample,
        averageTargets,
        resolveEffectiveRepeats(baseRepeat, n, "linear", "average")
      );
      const avgBinary = measureSearchStrategy(
        searchContext,
        binaryStrategy,
        sortedSample,
        averageTargets,
        resolveEffectiveRepeats(baseRepeat, n, "binary", "average")
      );

      results.average.push({
        n,
        sortMs: sortMetrics.avgSortMs,
        sortComparisons: sortMetrics.sortComparisons,
        linearMs: avgLinear.avgTimeMs,
        linearComparisons: avgLinear.avgComparisons,
        binaryMs: avgBinary.avgTimeMs,
        binaryComparisons: avgBinary.avgComparisons,
      });

      // --- Skenario 3: WORST CASE ---
      const worstLinear = measureSearchStrategy(
        searchContext,
        linearStrategy,
        sample,
        worstTargets,
        resolveEffectiveRepeats(baseRepeat, n, "linear", "worst")
      );
      const worstBinary = measureSearchStrategy(
        searchContext,
        binaryStrategy,
        sortedSample,
        worstTargets,
        resolveEffectiveRepeats(baseRepeat, n, "binary", "worst")
      );

      results.worst.push({
        n,
        sortMs: sortMetrics.avgSortMs,
        sortComparisons: sortMetrics.sortComparisons,
        linearMs: worstLinear.avgTimeMs,
        linearComparisons: worstLinear.avgComparisons,
        binaryMs: worstBinary.avgTimeMs,
        binaryComparisons: worstBinary.avgComparisons,
      });
    }

    return {
      preset,
      repeat: baseRepeat,
      sizes,
      scenarios: results,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Mengonversi seluruh hasil benchmark (Best, Average, Worst) menjadi string CSV
   * agar mudah diunduh dan diolah untuk tabel laporan TUBES.
   *
   * @param {{ scenarios: { best: Array, average: Array, worst: Array } }} benchmarkData
   * @returns {string}
   */
  function exportToCsv(benchmarkData) {
    if (!benchmarkData || !benchmarkData.scenarios) {
      return "";
    }

    const header = [
      "Skenario",
      "Ukuran_Data_N",
      "Merge_Sort_Manual_ms",
      "Linear_Iteratif_ms",
      "Langkah_Linear",
      "Binary_Rekursif_ms",
      "Langkah_Binary",
    ].join(",");

    const lines = [header];
    const order = ["best", "average", "worst"];

    for (let s = 0; s < order.length; s++) {
      const key = order[s];
      const rows = benchmarkData.scenarios[key] || [];
      const label = SCENARIO_META[key].label;

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        lines.push(
          [
            label,
            r.n,
            r.sortMs.toFixed(6),
            r.linearMs.toFixed(6),
            r.linearComparisons.toFixed(2),
            r.binaryMs.toFixed(6),
            r.binaryComparisons.toFixed(2),
          ].join(",")
        );
      }
    }

    return lines.join("\n");
  }

  return {
    SCENARIO_META,
    WORST_CASE_TARGET,
    sampleMovies,
    getSizesForPreset,
    runAllScenarios,
    exportToCsv,
  };
})();