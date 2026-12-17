/**
 * Error dari penyedia AI (Google/OpenAI) diterjemahkan ke kalimat awam beserta langkahnya.
 * Pesan teknis asli tidak pernah ditampilkan ke pengguna.
 */
export type AiErrorKind =
  | "bad_key" // kunci salah, dicabut, atau tidak berhak
  | "quota" // saldo/jatah habis, atau penagihan belum aktif
  | "rate_limit" // terlalu sering bertanya
  | "model_missing" // model tidak ada / tidak boleh dipakai kunci ini
  | "outage" // gangguan di sisi penyedia
  | "timeout"
  | "network"
  | "blocked" // jawaban diblokir filter keamanan
  | "too_complex" // terlalu banyak putaran alat
  | "bad_response"
  | "unknown";

export class AiProviderError extends Error {
  constructor(
    public readonly kind: AiErrorKind,
    public readonly status?: number,
  ) {
    super(`AI error: ${kind}${status ? ` (${status})` : ""}`);
    this.name = "AiProviderError";
  }
}

/** Ambil kode/pesan dari isi error penyedia (bentuk Google dan OpenAI), tanpa percaya bentuknya. */
function details(body: unknown): { status: string; code: string; message: string } {
  const error = body && typeof body === "object" && "error" in body ? (body as { error: unknown }).error : null;
  const pick = (key: string) =>
    error && typeof error === "object" && key in error && typeof (error as Record<string, unknown>)[key] === "string"
      ? ((error as Record<string, string>)[key] as string)
      : "";
  return { status: pick("status"), code: pick("code") || pick("type"), message: pick("message") };
}

/** Tentukan jenis masalah dari kode HTTP dan isi error penyedia. */
export function classifyHttpError(httpStatus: number, body: unknown): AiErrorKind {
  const { status, code, message } = details(body);
  const text = `${status} ${code} ${message}`.toLowerCase();

  if (httpStatus === 401 || httpStatus === 403) return "bad_key";
  if (httpStatus === 400 && /api key|api_key|invalid.*key/.test(text)) return "bad_key";
  if (httpStatus === 402) return "quota";
  if (httpStatus === 429) {
    if (/insufficient_quota|resource_exhausted|quota|billing|credit/.test(text)) return "quota";
    return "rate_limit";
  }
  if (httpStatus === 404 || (httpStatus === 400 && /model/.test(text) && /not found|not exist|not supported|invalid/.test(text))) {
    return "model_missing";
  }
  if (httpStatus >= 500) return "outage";
  return "unknown";
}

export type Audience = "owner" | "member";

/** Kalimat untuk pengguna. Pemilik diberi langkah di Pengaturan; anggota diminta menghubungi pemilik. */
export function friendlyAiMessage(kind: AiErrorKind, audience: Audience): string {
  const ask = audience === "owner" ? "" : " Hubungi pemilik keluarga.";
  switch (kind) {
    case "bad_key":
      return audience === "owner"
        ? "Kunci AI tidak diterima oleh penyedianya. Periksa atau ganti kunci di Pengaturan → AI."
        : "Kunci AI keluarga tidak diterima oleh penyedianya. Minta pemilik keluarga memeriksa atau menggantinya di Pengaturan → AI.";
    case "quota":
      return `Saldo atau jatah akun AI sudah habis. Isi saldo di situs penyedia, atau tunggu jatah gratis pulih.${ask}`;
    case "rate_limit":
      return "Terlalu banyak pertanyaan dalam waktu singkat. Coba lagi sebentar lagi.";
    case "model_missing":
      return audience === "owner"
        ? "Model AI yang dipilih sudah tidak tersedia untuk kunci ini. Buka Pengaturan → AI dan simpan ulang agar dipilihkan model lain."
        : "Model AI yang dipilih sudah tidak tersedia. Minta pemilik keluarga membuka Pengaturan → AI dan menyimpannya ulang.";
    case "outage":
      return "Layanan AI sedang bermasalah di sisi penyedia. Coba lagi nanti.";
    case "timeout":
      return "AI terlalu lama menjawab. Coba pertanyaan yang lebih singkat.";
    case "network":
      return "Tidak bisa terhubung ke layanan AI. Periksa koneksi internet lalu coba lagi.";
    case "blocked":
      return "AI tidak bisa menjawab pertanyaan ini. Coba ubah kalimatnya.";
    case "too_complex":
      return "Pertanyaannya terlalu luas untuk dijawab sekaligus. Coba bagi menjadi pertanyaan yang lebih kecil.";
    case "bad_response":
    case "unknown":
      return "Terjadi masalah saat bertanya ke AI. Coba lagi nanti.";
  }
}

/** Apakah pesan ini soal kunci/penagihan, sehingga pemilik perlu diberi tautan ke Pengaturan → AI. */
export function needsSettings(kind: AiErrorKind): boolean {
  return kind === "bad_key" || kind === "quota" || kind === "model_missing";
}

/** Error saat memanggil fetch (bukan respons HTTP): waktu habis atau tidak ada koneksi. */
export function classifyThrown(error: unknown): AiErrorKind {
  if (error instanceof AiProviderError) return error.kind;
  if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) return "timeout";
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "timeout";
  return error instanceof TypeError ? "network" : "unknown";
}
