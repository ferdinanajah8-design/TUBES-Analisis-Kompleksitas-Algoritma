/**
 * Modul Parser CSV untuk The Movies Dataset (movies_metadata.csv)
 *
 * Menangani format CSV standar RFC 4180 secara mandiri (tanpa library eksternal),
 * termasuk teks multiline di dalam tanda kutip (misalnya kolom overview) dan
 * tanda kutip ganda ter-escape ("").
 *
 * Output utama: array objek film { title, genres, popularity }
 */
const CsvParser = (() => {
  /**
   * Memecah isi teks CSV menjadi array dua dimensi (baris x kolom)
   * menggunakan pemindaian per karakter agar aman terhadap newline di dalam kutip.
   *
   * @param {string} csvText - Isi mentah file CSV
   * @returns {string[][]} Daftar baris beserta kolomnya
   */
  function parseCsvRecords(csvText) {
    if (!csvText || typeof csvText !== "string") {
      return [];
    }

    // Hapus UTF-8 BOM jika ada di awal file
    const text = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;

    const rows = [];
    let currentRow = [];
    let currentField = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (inQuotes) {
        if (ch === '"') {
          // Jika diikuti tanda kutip lagi (""), artinya tanda kutip literal di dalam teks
          if (i + 1 < text.length && text[i + 1] === '"') {
            currentField += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          currentField += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          currentRow.push(currentField);
          currentField = "";
        } else if (ch === "\r" || ch === "\n") {
          // Tangani pasangan CRLF (\r\n) sebagai satu pemisah baris
          if (ch === "\r" && i + 1 < text.length && text[i + 1] === "\n") {
            i++;
          }
          currentRow.push(currentField);
          if (currentRow.length > 1 || currentRow[0].trim() !== "") {
            rows.push(currentRow);
          }
          currentRow = [];
          currentField = "";
        } else {
          currentField += ch;
        }
      }
    }

    // Simpan baris terakhir jika file tidak diakhiri newline
    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      if (currentRow.length > 1 || currentRow[0].trim() !== "") {
        rows.push(currentRow);
      }
    }

    return rows;
  }

  /**
   * Mengekstrak nama genre dari format string list-of-dict milik The Movies Dataset.
   * Contoh input: "[{'id': 16, 'name': 'Animation'}, {'id': 35, 'name': 'Comedy'}]"
   * Contoh output: "Animation, Comedy"
   *
   * @param {string} rawGenres
   * @returns {string}
   */
  function parseGenres(rawGenres) {
    if (!rawGenres || typeof rawGenres !== "string") {
      return "-";
    }

    const genreNames = [];
    const regex = /['"]name['"]\s*:\s*['"]([^'"]+)['"]/g;
    let match;

    while ((match = regex.exec(rawGenres)) !== null) {
      const name = match[1].trim();
      if (name) {
        genreNames.push(name);
      }
    }

    return genreNames.length > 0 ? genreNames.join(", ") : "-";
  }

  /**
   * Mem-parsing nilai popularity menjadi angka yang valid.
   * Mengembalikan null jika nilai kosong atau tidak valid pada baris dataset yang rusak.
   *
   * @param {string} rawPopularity
   * @returns {number|null}
   */
  function parsePopularity(rawPopularity) {
    if (rawPopularity === undefined || rawPopularity === null) {
      return null;
    }

    const cleaned = String(rawPopularity).trim();
    if (!cleaned) {
      return null;
    }

    const num = Number(cleaned);
    if (!Number.isFinite(num)) {
      return null;
    }

    return Number(num.toFixed(2));
  }

  /**
   * Memproses teks CSV The Movies Dataset menjadi daftar objek film terstruktur.
   * Kolom wajib: title, genres, popularity.
   *
   * @param {string} csvText
   * @returns {{ movies: Array<{title: string, genres: string, popularity: number|null}>, totalRows: number, skippedRows: number }}
   */
  function parseMoviesDataset(csvText) {
    const records = parseCsvRecords(csvText);
    if (records.length <= 1) {
      return { movies: [], totalRows: 0, skippedRows: 0 };
    }

    const headers = records[0].map((h) => h.trim().toLowerCase());

    // Cari indeks kolom secara dinamis dari header, dengan fallback posisi standar Kaggle
    let titleIdx = headers.indexOf("title");
    let genresIdx = headers.indexOf("genres");
    let popularityIdx = headers.indexOf("popularity");

    if (titleIdx === -1) titleIdx = 20;
    if (genresIdx === -1) genresIdx = 3;
    if (popularityIdx === -1) popularityIdx = 10;

    const movies = [];
    let skippedRows = 0;
    const totalRows = records.length - 1;

    for (let i = 1; i < records.length; i++) {
      const cols = records[i];

      // Lewati baris yang rusak / jumlah kolomnya terpotong sehingga tidak memiliki title
      if (cols.length <= titleIdx) {
        skippedRows++;
        continue;
      }

      const title = (cols[titleIdx] || "").trim();
      if (!title) {
        skippedRows++;
        continue;
      }

      const genres = cols.length > genresIdx ? parseGenres(cols[genresIdx]) : "-";
      const popularity =
        cols.length > popularityIdx ? parsePopularity(cols[popularityIdx]) : null;

      movies.push({
        title,
        genres,
        popularity,
      });
    }

    return {
      movies,
      totalRows,
      skippedRows,
    };
  }

  return {
    parseCsvRecords,
    parseGenres,
    parsePopularity,
    parseMoviesDataset,
  };
})();