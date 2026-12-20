/**
 * Modul Visualisasi Grafik Benchmark (<canvas>)
 *
 * Menggambar grafik perbandingan Waktu Eksekusi (ms) vs Ukuran Data (N)
 * antara Linear Search (Iteratif) dan Binary Search (Rekursif) secara mandiri
 * tanpa library eksternal.
 *
 * Fitur utama:
 * - Skala sumbu X proporsional terhadap nilai N (menghindari distorsi bentuk kurva O(n)).
 * - Skala sumbu Y adaptif (otomatis menyesuaikan presisi desimal untuk skala mikrodetik).
 * - Resolusi tajam 2x (Retina/HiDPI) dengan latar putih solid, judul, label sumbu,
 *   dan legenda di dalam canvas agar siap langsung diekspor sebagai PNG untuk laporan.
 */
const BenchmarkChart = (() => {
  const LOGICAL_WIDTH = 912;
  const LOGICAL_HEIGHT = 380;
  const EXPORT_SCALE = 2;

  const COLORS = {
    background: "#ffffff",
    grid: "#e5e7eb",
    axis: "#9ca3af",
    title: "#111827",
    text: "#374151",
    muted: "#6b7280",
    linear: "#dc2626",
    binary: "#2563eb",
  };

  /**
   * Menyiapkan ukuran internal canvas pada resolusi 2x agar teks dan garis
   * terlihat tajam baik di layar maupun saat diunduh menjadi PNG.
   *
   * @param {HTMLCanvasElement} canvas
   * @returns {CanvasRenderingContext2D}
   */
  function prepareContext(canvas) {
    const targetWidth = LOGICAL_WIDTH * EXPORT_SCALE;
    const targetHeight = LOGICAL_HEIGHT * EXPORT_SCALE;

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);

    // Isi latar putih solid agar hasil ekspor PNG tidak transparan
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    return ctx;
  }

  /**
   * Menghitung batas maksimum sumbu yang "rapi" (kelipatan 1, 2, 2.5, 5, atau 10)
   * supaya label angka pada grid mudah dibaca di laporan.
   *
   * @param {number} rawMax
   * @returns {number}
   */
  function computeNiceMax(rawMax) {
    if (!Number.isFinite(rawMax) || rawMax <= 0) {
      return 0.001;
    }

    // Beri ruang kosong sekitar 12% di atas titik tertinggi
    const padded = rawMax * 1.12;
    const exponent = Math.floor(Math.log10(padded));
    const magnitude = Math.pow(10, exponent);
    const normalized = padded / magnitude;

    let niceNormalized;
    if (normalized <= 1) niceNormalized = 1;
    else if (normalized <= 1.5) niceNormalized = 1.5;
    else if (normalized <= 2) niceNormalized = 2;
    else if (normalized <= 2.5) niceNormalized = 2.5;
    else if (normalized <= 3) niceNormalized = 3;
    else if (normalized <= 4) niceNormalized = 4;
    else if (normalized <= 5) niceNormalized = 5;
    else if (normalized <= 6) niceNormalized = 6;
    else if (normalized <= 8) niceNormalized = 8;
    else niceNormalized = 10;

    return niceNormalized * magnitude;
  }

  /**
   * Memformat angka waktu (ms) pada sumbu Y secara adaptif sesuai besaran nilainya.
   *
   * @param {number} value
   * @param {number} maxVal
   * @returns {string}
   */
  function formatTimeTick(value, maxVal) {
    if (value === 0) return "0";
    if (maxVal >= 10) return value.toFixed(2);
    if (maxVal >= 1) return value.toFixed(3);
    if (maxVal >= 0.05) return value.toFixed(4);
    if (maxVal >= 0.005) return value.toFixed(5);
    return value.toFixed(6);
  }

  /**
   * Memformat angka ukuran data N pada sumbu X (mis. 10000 -> "10.000").
   *
   * @param {number} n
   * @returns {string}
   */
  function formatSizeTick(n) {
    return Math.round(n).toLocaleString("id-ID");
  }

  /**
   * Menghasilkan daftar nilai tick untuk sumbu X secara proporsional.
   * Jika semua titik data berjarak cukup lebar (seperti preset standar 100..1000),
   * gunakan grid teratur yang mudah dibaca dan bebas tumpang tindih.
   *
   * @param {Array<{n: number}>} rows
   * @returns {{ maxX: number, ticks: number[] }}
   */
  function computeXAxisScale(rows) {
    let maxN = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].n > maxN) maxN = rows[i].n;
    }

    if (maxN <= 0) {
      return { maxX: 1000, ticks: [0, 200, 400, 600, 800, 1000] };
    }

    // Jika rentang tepat di 100..1000 (preset standar TUBES), gunakan kelipatan 200
    if (maxN === 1000) {
      return { maxX: 1000, ticks: [0, 200, 400, 600, 800, 1000] };
    }

    const tickCount = 5;
    const rawStep = maxN / tickCount;
    const exponent = Math.floor(Math.log10(rawStep));
    const magnitude = Math.pow(10, exponent);
    const ratio = rawStep / magnitude;

    let niceStep;
    if (ratio <= 1) niceStep = 1 * magnitude;
    else if (ratio <= 2) niceStep = 2 * magnitude;
    else if (ratio <= 2.5) niceStep = 2.5 * magnitude;
    else if (ratio <= 5) niceStep = 5 * magnitude;
    else niceStep = 10 * magnitude;

    const niceMaxX = Math.ceil(maxN / niceStep) * niceStep;
    const ticks = [];
    for (let val = 0; val <= niceMaxX + niceStep * 0.001; val += niceStep) {
      ticks.push(Math.round(val));
    }

    return { maxX: niceMaxX, ticks };
  }

  /**
   * Menampilkan tampilan kosong sebelum benchmark dijalankan.
   *
   * @param {HTMLCanvasElement} canvas
   * @param {string} [message]
   */
  function renderEmpty(
    canvas,
    message = "Jalankan benchmark untuk menampilkan grafik waktu eksekusi vs ukuran data."
  ) {
    if (!canvas) return;
    const ctx = prepareContext(canvas);

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 16, LOGICAL_WIDTH - 32, LOGICAL_HEIGHT - 32);

    ctx.fillStyle = COLORS.muted;
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
  }

  /**
   * Menggambar grafik perbandingan Waktu Eksekusi (ms) vs Ukuran Data (N)
   * untuk satu skenario pengujian (Best, Average, atau Worst Case).
   *
   * @param {HTMLCanvasElement} canvas
   * @param {Array<{
   *   n: number,
   *   sortMs: number,
   *   linearMs: number,
   *   linearComparisons: number,
   *   binaryMs: number,
   *   binaryComparisons: number
   * }>} rows
   * @param {{ scenarioLabel?: string }} [options]
   */
  function renderTimeChart(canvas, rows, options = {}) {
    if (!canvas) return;

    if (!Array.isArray(rows) || rows.length === 0) {
      renderEmpty(canvas);
      return;
    }

    const ctx = prepareContext(canvas);
    const scenarioLabel = options.scenarioLabel || "Benchmark";

    // Area margin grafik
    const padLeft = 84;
    const padRight = 32;
    const padTop = 64;
    const padBottom = 58;
    const plotW = LOGICAL_WIDTH - padLeft - padRight;
    const plotH = LOGICAL_HEIGHT - padTop - padBottom;

    // 1. Judul Grafik di dalam canvas (berguna saat diekspor ke PNG untuk laporan)
    ctx.fillStyle = COLORS.title;
    ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(`Waktu Eksekusi vs Ukuran Data — ${scenarioLabel}`, padLeft, 24);

    // 2. Legenda di kanan atas
    const legendY = 44;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.textAlign = "left";

    // Item Legenda 1: Linear Search
    ctx.strokeStyle = COLORS.linear;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padLeft, legendY - 4);
    ctx.lineTo(padLeft + 18, legendY - 4);
    ctx.stroke();

    ctx.fillStyle = COLORS.linear;
    ctx.beginPath();
    ctx.arc(padLeft + 9, legendY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.text;
    ctx.fillText("Linear Search (Iteratif)", padLeft + 26, legendY);

    // Item Legenda 2: Binary Search
    const legend2X = padLeft + 200;
    ctx.strokeStyle = COLORS.binary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(legend2X, legendY - 4);
    ctx.lineTo(legend2X + 18, legendY - 4);
    ctx.stroke();

    ctx.fillStyle = COLORS.binary;
    ctx.beginPath();
    ctx.arc(legend2X + 9, legendY - 4, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.text;
    ctx.fillText("Binary Search (Rekursif)", legend2X + 26, legendY);

    // 3. Hitung skala sumbu X (proporsional terhadap N) dan sumbu Y
    const { maxX, ticks: xTicks } = computeXAxisScale(rows);

    let rawMaxY = 0;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].linearMs > rawMaxY) rawMaxY = rows[i].linearMs;
      if (rows[i].binaryMs > rawMaxY) rawMaxY = rows[i].binaryMs;
    }
    const maxY = computeNiceMax(rawMaxY);

    const toX = (nVal) => padLeft + (nVal / maxX) * plotW;
    const toY = (msVal) => padTop + plotH - (msVal / maxY) * plotH;

    // 4. Grid horizontal & label sumbu Y
    const ySteps = 5;
    ctx.font = '11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.textBaseline = "middle";

    for (let g = 0; g <= ySteps; g++) {
      const y = padTop + (plotH / ySteps) * g;
      const val = maxY * (1 - g / ySteps);

      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();

      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = "right";
      ctx.fillText(formatTimeTick(val, maxY), padLeft - 10, y);
    }

    // 5. Grid vertikal & label sumbu X (proporsional)
    ctx.textBaseline = "top";
    for (let t = 0; t < xTicks.length; t++) {
      const tickVal = xTicks[t];
      const x = toX(tickVal);

      ctx.strokeStyle = "#f1f5f9";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();

      // Garis tick kecil pada sumbu X
      ctx.strokeStyle = COLORS.axis;
      ctx.beginPath();
      ctx.moveTo(x, padTop + plotH);
      ctx.lineTo(x, padTop + plotH + 5);
      ctx.stroke();

      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = "center";
      ctx.fillText(formatSizeTick(tickVal), x, padTop + plotH + 9);
    }

    // 6. Garis sumbu utama X dan Y
    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, padTop + plotH);
    ctx.lineTo(padLeft + plotW, padTop + plotH);
    ctx.stroke();

    // 7. Label judul sumbu X dan Y
    ctx.fillStyle = COLORS.text;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Ukuran Data (N Film)", padLeft + plotW / 2, LOGICAL_HEIGHT - 12);

    ctx.save();
    ctx.translate(20, padTop + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Waktu Eksekusi Rata-rata (ms)", 0, 0);
    ctx.restore();

    // 8. Fungsi plot garis & titik data
    function plotSeries(valueKey, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();

      for (let i = 0; i < rows.length; i++) {
        const x = toX(rows[i].n);
        const y = toY(rows[i][valueKey]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Titik marker dengan cincin putih agar kontras saat garis berdekatan
      for (let i = 0; i < rows.length; i++) {
        const x = toX(rows[i].n);
        const y = toY(rows[i][valueKey]);

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Gambar Linear dulu, lalu Binary di atasnya agar tidak tertutup jika nilainya sangat dekat
    plotSeries("linearMs", COLORS.linear);
    plotSeries("binaryMs", COLORS.binary);
  }

  /**
   * Mengunduh isi grafik canvas saat ini sebagai file gambar PNG beresolusi tinggi.
   *
   * @param {HTMLCanvasElement} canvas
   * @param {string} filename
   */
  function exportAsPng(canvas, filename = "grafik_benchmark_aka.png") {
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return {
    renderEmpty,
    renderTimeChart,
    exportAsPng,
  };
})();