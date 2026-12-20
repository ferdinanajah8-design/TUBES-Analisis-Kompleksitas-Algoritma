/**
 * Modul Pengendali Utama Aplikasi (app.js)
 *
 * Menghubungkan elemen antarmuka DOM pada index.html dengan seluruh modul inti:
 * - CsvParser       (js/csvParser.js)
 * - MergeSort       (js/mergeSort.js)
 * - Strategy Pattern (js/searchStrategy.js)
 * - BenchmarkRunner (js/benchmark.js)
 * - BenchmarkChart  (js/chart.js)
 */
document.addEventListener("DOMContentLoaded", () => {
  // Referensi seluruh elemen DOM
  const elements = {
    // Bagian 1: Dataset
    csvFile: document.getElementById("csvFile"),
    totalMoviesStat: document.getElementById("totalMoviesStat"),
    sortTimeStat: document.getElementById("sortTimeStat"),
    datasetStatus: document.getElementById("datasetStatus"),

    // Bagian 2: Pencarian Katalog Film
    searchForm: document.getElementById("searchForm"),
    searchInput: document.getElementById("searchInput"),
    algorithmSelect: document.getElementById("algorithmSelect"),
    searchBtn: document.getElementById("searchBtn"),
    randomTitleBtn: document.getElementById("randomTitleBtn"),
    searchResultBox: document.getElementById("searchResultBox"),
    resultBadge: document.getElementById("resultBadge"),
    resultAlgorithm: document.getElementById("resultAlgorithm"),
    resultTitle: document.getElementById("resultTitle"),
    resultGenres: document.getElementById("resultGenres"),
    resultPopularity: document.getElementById("resultPopularity"),
    resultIndex: document.getElementById("resultIndex"),
    resultComparisons: document.getElementById("resultComparisons"),
    resultTime: document.getElementById("resultTime"),

    // Bagian 3: Benchmark & Grafik
    sizePresetSelect: document.getElementById("sizePresetSelect"),
    repeatInput: document.getElementById("repeatInput"),
    runBenchmarkBtn: document.getElementById("runBenchmarkBtn"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportChartBtn: document.getElementById("exportChartBtn"),
    benchmarkStatus: document.getElementById("benchmarkStatus"),
    scenarioTabs: document.querySelectorAll(".tab-btn"),
    scenarioDescription: document.getElementById("scenarioDescription"),
    benchmarkBody: document.getElementById("benchmarkBody"),
    chartTitle: document.getElementById("chartTitle"),
    timeChart: document.getElementById("timeChart"),
  };

  // Inisialisasi Strategy Pattern (kontrak tunggal melalui MovieSearchContext)
  const strategies = {
    linear: new LinearSearchStrategy(),
    binary: new BinarySearchStrategy(),
  };
  const searchContext = new MovieSearchContext(strategies.linear);

  // State aplikasi
  const state = {
    rawMovies: [],       // Urutan asli dataset untuk Linear Search
    sortedMovies: [],    // Hasil Merge Sort Manual berdasarkan title untuk Binary Search
    initialSortMs: 0,
    benchmarkData: null,
    activeScenario: "best",
    isRunningBenchmark: false,
  };

  /**
   * Mengatur status aktif/nonaktif kontrol pencarian dan benchmark.
   *
   * @param {boolean} enabled
   */
  function setInteractiveControlsEnabled(enabled) {
    elements.searchInput.disabled = !enabled;
    elements.algorithmSelect.disabled = !enabled;
    elements.searchBtn.disabled = !enabled;
    elements.randomTitleBtn.disabled = !enabled;
    elements.sizePresetSelect.disabled = !enabled;
    elements.repeatInput.disabled = !enabled;
    elements.runBenchmarkBtn.disabled = !enabled;
  }

  /**
   * Memformat angka jumlah langkah/perbandingan (bilangan bulat tanpa desimal,
   * sedangkan rata-rata pecahan ditampilkan dengan 2 angka di belakang koma).
   *
   * @param {number} value
   * @returns {string}
   */
  function formatComparisons(value) {
    if (!Number.isFinite(value)) return "0";
    if (Math.abs(value - Math.round(value)) < 0.005) {
      return Math.round(value).toLocaleString("id-ID");
    }
    return value.toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  /**
   * Menampilkan hasil pencarian film ke panel hasil pada Bagian 2.
   *
   * @param {object} result - Objek hasil dari MovieSearchContext.executeSearch()
   * @param {string} query - Judul film yang dicari pengguna
   * @param {number} datasetLength - Total film pada dataset yang dicari
   * @param {boolean} usedSortedData - Apakah strategi memakai data terurut
   */
  function renderSearchResult(result, query, datasetLength, usedSortedData) {
    elements.searchResultBox.classList.remove("hidden");

    const sourceLabel = usedSortedData ? "Data Terurut (Merge Sort)" : "Data Asli (Belum Terurut)";
    elements.resultAlgorithm.textContent = `${result.algorithmName} • ${sourceLabel}`;

    if (result.found && result.movie) {
      elements.resultBadge.textContent = "Film Ditemukan";
      elements.resultBadge.className = "badge badge-found";

      elements.resultTitle.textContent = result.movie.title;
      elements.resultGenres.textContent = result.movie.genres || "-";
      elements.resultPopularity.textContent =
        result.movie.popularity !== null ? result.movie.popularity.toFixed(2) : "-";
      elements.resultIndex.textContent = `${result.index.toLocaleString("id-ID")} (dari ${datasetLength.toLocaleString("id-ID")} film)`;
    } else {
      elements.resultBadge.textContent = "Tidak Ditemukan";
      elements.resultBadge.className = "badge badge-not-found";

      elements.resultTitle.textContent = `Judul "${query}" tidak tersedia di katalog`;
      elements.resultGenres.textContent = "-";
      elements.resultPopularity.textContent = "-";
      elements.resultIndex.textContent = "-1 (tidak ditemukan)";
    }

    elements.resultComparisons.textContent = `${result.comparisons.toLocaleString("id-ID")} langkah`;
    elements.resultTime.textContent = `${result.timeMs.toFixed(4)} ms`;
  }

  /**
   * Menjalankan pencarian film menggunakan kontrak Strategy Pattern aktif.
   */
  function performMovieSearch() {
    if (state.rawMovies.length === 0) return;

    const query = elements.searchInput.value.trim();
    if (!query) {
      elements.searchInput.focus();
      return;
    }

    const selectedKey = elements.algorithmSelect.value;
    const chosenStrategy = strategies[selectedKey] || strategies.linear;
    searchContext.setStrategy(chosenStrategy);

    // Pemanggil cukup memeriksa kontrak requiresSortedData() tanpa bergantung pada detail algoritma
    const useSorted = searchContext.getStrategy().requiresSortedData();
    const dataset = useSorted ? state.sortedMovies : state.rawMovies;

    const result = searchContext.executeSearch(dataset, query);
    renderSearchResult(result, query, dataset.length, useSorted);
  }

  /**
   * Merender tabel hasil benchmark untuk skenario yang sedang aktif.
   *
   * @param {Array} rows
   */
  function renderBenchmarkTable(rows) {
    elements.benchmarkBody.innerHTML = "";

    if (!Array.isArray(rows) || rows.length === 0) {
      const emptyTr = document.createElement("tr");
      emptyTr.innerHTML = `<td colspan="6" class="empty-row">Belum ada data pengujian.</td>`;
      elements.benchmarkBody.appendChild(emptyTr);
      return;
    }

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.n.toLocaleString("id-ID")}</td>
        <td class="badge-sort">${r.sortMs.toFixed(4)}</td>
        <td class="badge-linear">${r.linearMs.toFixed(6)}</td>
        <td>${formatComparisons(r.linearComparisons)}</td>
        <td class="badge-binary">${r.binaryMs.toFixed(6)}</td>
        <td>${formatComparisons(r.binaryComparisons)}</td>
      `;
      elements.benchmarkBody.appendChild(tr);
    }
  }

  /**
   * Memperbarui deskripsi skenario, judul grafik, tabel, dan visualisasi canvas
   * sesuai tab skenario yang sedang aktif (Best / Average / Worst Case).
   */
  function renderActiveScenarioView() {
    const meta = BenchmarkRunner.SCENARIO_META[state.activeScenario];
    if (meta) {
      elements.scenarioDescription.innerHTML = meta.description;
      elements.chartTitle.textContent = `Grafik Waktu Eksekusi vs Ukuran Data — ${meta.label}`;
    }

    if (!state.benchmarkData || !state.benchmarkData.scenarios) {
      renderBenchmarkTable([]);
      BenchmarkChart.renderEmpty(elements.timeChart);
      return;
    }

    const rows = state.benchmarkData.scenarios[state.activeScenario] || [];
    renderBenchmarkTable(rows);
    BenchmarkChart.renderTimeChart(elements.timeChart, rows, {
      scenarioLabel: meta ? meta.label : state.activeScenario,
    });
  }

  /**
   * Mengunduh teks sebagai file (digunakan untuk ekspor tabel hasil benchmark CSV).
   *
   * @param {string} content
   * @param {string} filename
   * @param {string} mimeType
   */
  function downloadTextFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // Event Listener 1: Unggah & Parse File CSV + Merge Sort Awal
  // =========================================================================
  elements.csvFile.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setInteractiveControlsEnabled(false);
    elements.exportCsvBtn.disabled = true;
    elements.exportChartBtn.disabled = true;
    elements.searchResultBox.classList.add("hidden");
    elements.totalMoviesStat.textContent = "...";
    elements.sortTimeStat.textContent = "...";
    elements.datasetStatus.innerHTML = `Membaca dan mem-parsing <strong>${file.name}</strong> serta menjalankan <em>Merge Sort</em> manual...`;

    const reader = new FileReader();

    reader.onload = () => {
      // Jeda singkat agar teks status sempat dirender sebelum proses parsing & sorting
      setTimeout(() => {
        try {
          const parsed = CsvParser.parseMoviesDataset(reader.result);

          if (parsed.movies.length === 0) {
            state.rawMovies = [];
            state.sortedMovies = [];
            state.benchmarkData = null;

            elements.totalMoviesStat.textContent = "0";
            elements.sortTimeStat.textContent = "-";
            elements.datasetStatus.innerHTML =
              "Gagal menemukan data film yang valid. Pastikan file yang dipilih adalah <strong>movies_metadata.csv</strong>.";
            renderActiveScenarioView();
            return;
          }

          // Urutkan salinan dataset sekali di awal memakai Merge Sort Manual untuk Binary Search
          const sortResult = MergeSort.sortByTitleWithMetrics(parsed.movies);

          state.rawMovies = parsed.movies;
          state.sortedMovies = sortResult.sortedMovies;
          state.initialSortMs = sortResult.timeMs;
          state.benchmarkData = null;

          elements.totalMoviesStat.textContent = parsed.movies.length.toLocaleString("id-ID");
          elements.sortTimeStat.textContent = `${sortResult.timeMs.toFixed(2)} ms`;

          const skippedNote =
            parsed.skippedRows > 0
              ? ` (${parsed.skippedRows.toLocaleString("id-ID")} baris tidak valid dilewati)`
              : "";

          elements.datasetStatus.innerHTML =
            `Berhasil memuat <strong>${parsed.movies.length.toLocaleString("id-ID")}</strong> film${skippedNote}. ` +
            `Pengurutan awal <em>Merge Sort Manual</em> selesai dalam <strong>${sortResult.timeMs.toFixed(2)} ms</strong> ` +
            `(${sortResult.comparisons.toLocaleString("id-ID")} perbandingan).`;

          elements.benchmarkStatus.innerHTML =
            "Dataset siap. Klik <strong>Jalankan Benchmark</strong> untuk memulai pengujian Best, Average, dan Worst Case.";

          setInteractiveControlsEnabled(true);
          renderActiveScenarioView();
        } catch (err) {
          elements.datasetStatus.textContent = `Terjadi kesalahan saat memproses dataset: ${err.message}`;
          elements.totalMoviesStat.textContent = "-";
          elements.sortTimeStat.textContent = "-";
        }
      }, 20);
    };

    reader.onerror = () => {
      elements.datasetStatus.textContent = "Gagal membaca file CSV dari perangkat.";
      elements.totalMoviesStat.textContent = "-";
      elements.sortTimeStat.textContent = "-";
    };

    reader.readAsText(file, "UTF-8");
  });

  // =========================================================================
  // Event Listener 2: Pencarian Katalog Film & Pertukaran Strategy
  // =========================================================================
  elements.searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    performMovieSearch();
  });

  // Saat pengguna mengganti mode algoritma di dropdown, langsung jalankan ulang
  // pencarian jika sudah ada judul di kolom input agar perbandingan langkah terlihat instan.
  elements.algorithmSelect.addEventListener("change", () => {
    const selectedKey = elements.algorithmSelect.value;
    if (strategies[selectedKey]) {
      searchContext.setStrategy(strategies[selectedKey]);
    }
    if (
      state.rawMovies.length > 0 &&
      elements.searchInput.value.trim() !== "" &&
      !elements.searchResultBox.classList.contains("hidden")
    ) {
      performMovieSearch();
    }
  });

  // Tombol bantu untuk memilih judul acak dari dataset asli agar mudah saat demo
  elements.randomTitleBtn.addEventListener("click", () => {
    if (state.rawMovies.length === 0) return;
    const randomIdx = Math.floor(Math.random() * state.rawMovies.length);
    elements.searchInput.value = state.rawMovies[randomIdx].title;
    performMovieSearch();
  });

  // =========================================================================
  // Event Listener 3: Eksekusi Benchmark & Perpindahan Tab Skenario
  // =========================================================================
  elements.runBenchmarkBtn.addEventListener("click", async () => {
    if (state.rawMovies.length === 0 || state.isRunningBenchmark) return;

    const preset = elements.sizePresetSelect.value;
    const repeat = Math.max(100, Math.min(50000, parseInt(elements.repeatInput.value, 10) || 2000));
    elements.repeatInput.value = repeat;

    state.isRunningBenchmark = true;
    setInteractiveControlsEnabled(false);
    elements.csvFile.disabled = true;
    elements.exportCsvBtn.disabled = true;
    elements.exportChartBtn.disabled = true;

    elements.benchmarkStatus.innerHTML = "Menyiapkan pengujian benchmark...";

    try {
      const result = await BenchmarkRunner.runAllScenarios(state.rawMovies, {
        preset,
        repeat,
        onProgress: ({ currentStep, totalSteps, n }) => {
          elements.benchmarkStatus.innerHTML =
            `Menjalankan benchmark (${currentStep}/${totalSteps}): ` +
            `menguji sampel <strong>N = ${n.toLocaleString("id-ID")}</strong> film pada Best, Average, dan Worst Case...`;
        },
      });

      state.benchmarkData = result;
      renderActiveScenarioView();

      elements.benchmarkStatus.innerHTML =
        `Benchmark selesai pada <strong>${result.sizes.length} variasi ukuran data</strong> ` +
        `(N = ${result.sizes[0].toLocaleString("id-ID")} s.d. ${result.sizes[result.sizes.length - 1].toLocaleString("id-ID")}, ` +
        `pengulangan dasar ${result.repeat.toLocaleString("id-ID")}x). ` +
        `Gunakan tab di bawah untuk melihat <strong>Best</strong>, <strong>Average</strong>, dan <strong>Worst Case</strong>.`;

      elements.exportCsvBtn.disabled = false;
      elements.exportChartBtn.disabled = false;
    } catch (err) {
      elements.benchmarkStatus.textContent = `Benchmark gagal dijalankan: ${err.message}`;
    } finally {
      state.isRunningBenchmark = false;
      elements.csvFile.disabled = false;
      setInteractiveControlsEnabled(state.rawMovies.length > 0);
    }
  });

  // Perpindahan tab Best / Average / Worst Case
  elements.scenarioTabs.forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const scenarioKey = tabBtn.getAttribute("data-scenario");
      if (!scenarioKey || scenarioKey === state.activeScenario) return;

      state.activeScenario = scenarioKey;

      elements.scenarioTabs.forEach((btn) => {
        const isActive = btn.getAttribute("data-scenario") === scenarioKey;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
      });

      renderActiveScenarioView();
    });
  });

  // =========================================================================
  // Event Listener 4: Ekspor Hasil Tabel (CSV) & Grafik (PNG) untuk Laporan
  // =========================================================================
  elements.exportCsvBtn.addEventListener("click", () => {
    if (!state.benchmarkData) return;
    const csvContent = BenchmarkRunner.exportToCsv(state.benchmarkData);
    const filename = `hasil_benchmark_${state.benchmarkData.preset}.csv`;
    downloadTextFile(csvContent, filename, "text/csv;charset=utf-8;");
  });

  elements.exportChartBtn.addEventListener("click", () => {
    if (!state.benchmarkData) return;
    const filename = `grafik_${state.activeScenario}_${state.benchmarkData.preset}.png`;
    BenchmarkChart.exportAsPng(elements.timeChart, filename);
  });

  // Inisialisasi tampilan awal canvas & deskripsi skenario
  renderActiveScenarioView();
});