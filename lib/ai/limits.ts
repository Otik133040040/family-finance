/** Batas ukuran masukan dari browser; dicek ulang di server. */
export const QUESTION_MAX_CHARS = 600;
export const HISTORY_MAX_MESSAGES = 7;
export const HISTORY_MAX_CHARS = 1500;
export const SUGGESTED_QUESTIONS_MAX = 2;

export const QUICK_QUESTIONS = [
  "Apakah bulan ini boros?",
  "Ringkas keuangan bulan ini",
  "Anggaran mana yang hampir habis?",
  "Berapa yang bisa ditabung bulan depan?",
] as const;
