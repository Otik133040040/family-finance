import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Panduan" };

// Bila sebuah fitur atau nama tombol berubah, perbarui juga teks di sini.
const TOPICS: { title: string; icon: string; points: string[] }[] = [
  {
    title: "Mulai dari mana?",
    icon: "lightbulb",
    points: [
      "Buka Dompet, lalu tambahkan tempat uang Anda: tunai, rekening bank, e-wallet, atau tabungan.",
      "Isi saldo awal sesuai uang yang ada sekarang.",
      "Catat setiap pemasukan dan pengeluaran lewat tombol tambah (+). Saldo dompet berubah sendiri.",
      "Hanya pemilik keluarga yang bisa menambah atau mengubah dompet dan kategori.",
    ],
  },
  {
    title: "Pemasukan, Pengeluaran, atau Transfer?",
    icon: "swap_horiz",
    points: [
      "Pemasukan: uang masuk ke keluarga, misalnya gaji atau bonus.",
      "Pengeluaran: uang dipakai, misalnya belanja atau bayar listrik.",
      "Transfer: uang hanya pindah antar dompet sendiri, misalnya tarik tunai atau isi GoPay. Tidak dihitung sebagai pemasukan maupun pengeluaran.",
    ],
  },
  {
    title: "Anggaran dan alokasi gaji",
    icon: "pie_chart",
    points: [
      "Di Anggaran, tentukan batas belanja tiap kategori untuk satu bulan.",
      "Warna oranye berarti sudah terpakai 80% atau lebih, merah berarti melebihi batas.",
      "Anggaran tidak berulang sendiri. Pakai “Salin dari bulan lalu” di awal bulan.",
      "Amplop alokasi membagi pemasukan bulan itu (awalnya 50/20/20/10). Pemilik bisa mengubah persennya.",
    ],
  },
  {
    title: "Investasi",
    icon: "trending_up",
    points: [
      "Buat dulu dompet bertipe Investasi, misalnya Bibit, lalu isi uangnya lewat Transfer.",
      "“Kas belum diinvestasikan” adalah uang di dompet itu yang belum dibelikan apa pun.",
      "Tombol Beli memindahkan kas menjadi aset. Kekayaan bersih tidak berubah.",
      "Harga tidak diambil otomatis. Pakai “Perbarui nilai” sesekali supaya untung atau ruginya terlihat.",
    ],
  },
  {
    title: "Tagihan dan target tabungan",
    icon: "event_repeat",
    points: [
      "Tagihan: simpan tagihan rutin seperti listrik atau SPP. Tombol Bayar mencatat pengeluarannya dan memajukan jatuh tempo.",
      "Tagihan yang jatuh tempo dalam 3 hari muncul di ikon lonceng.",
      "Target Tabungan: tentukan nominal dan tanggal, lalu catat setoran. Aplikasi menyarankan jumlah tabungan per bulan.",
    ],
  },
  {
    title: "Utang, piutang, dan zakat",
    icon: "volunteer_activism",
    points: [
      "Utang adalah uang yang kita pinjam. Piutang adalah uang kita yang dipinjam orang lain.",
      "Catat setiap cicilan supaya sisanya terlihat. Sisa utang mengurangi kekayaan bersih.",
      "Zakat & Sedekah: hitung zakat maal dengan harga emas yang Anda isi, lalu catat pembayarannya.",
    ],
  },
  {
    title: "Mengajak anggota keluarga",
    icon: "person_add",
    points: [
      "Pemilik membuka Pengaturan → Anggota Keluarga, lalu membagikan kode undangan.",
      "Anggota mendaftar dengan emailnya sendiri, lalu memilih “Gabung keluarga” dan memasukkan kode.",
      "Anak yang tidak punya akun bisa ditambahkan sebagai anggota tanpa login.",
    ],
  },
  {
    title: "Pasang di HP, sembunyikan saldo, dan backup",
    icon: "phone_iphone",
    points: [
      "Android (Chrome): buka menu ⋮, pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.",
      "iPhone (Safari): tekan tombol Bagikan, pilih “Tambahkan ke Layar Utama”.",
      "Ikon mata menyembunyikan semua nominal, berguna saat membuka aplikasi di tempat umum.",
      "Di Impor & Backup Anda bisa mengunduh seluruh data. Foto struk tidak ikut tersimpan di file backup.",
    ],
  },
  {
    title: "Tanya AI",
    icon: "forum",
    points: [
      "Tombol Tanya AI (di bagian atas layar, atau di menu Lainnya di HP) membuka asisten yang menjawab pertanyaan soal keuangan keluarga Anda, misalnya “Apakah bulan ini boros?”.",
      "Pemilik keluarga mengaktifkannya sekali di Pengaturan → Tanya AI dengan kunci AI milik sendiri (Google Gemini atau OpenAI). Halaman itu menjelaskan cara mendapatkan kuncinya.",
      "Semua anggota keluarga bisa bertanya. Ada batas pertanyaan per hari yang bisa diatur pemilik, supaya biaya di akun penyedia terkendali.",
      "AI hanya membaca data; ia tidak mencatat atau mengubah apa pun. Pertanyaan di luar keuangan keluarga dan cara memakai aplikasi tidak dijawab.",
      "Data hanya dikirim ke penyedia AI saat Anda bertanya, dan hanya bagian yang dibutuhkan untuk jawabannya. Jawaban AI berupa saran umum dan bisa keliru.",
    ],
  },
];

export default function GuidePage() {
  return (
    <>
      <PageHeader title="Panduan" description="Ketuk judulnya untuk membuka penjelasan." />
      <div className="flex w-full max-w-3xl flex-col gap-gutter-md">
        {TOPICS.map((topic, index) => (
          <details
            key={topic.title}
            open={index === 0}
            className="group rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card"
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-gutter-md rounded-lg p-gutter-lg focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none [&::-webkit-details-marker]:hidden">
              <Icon name={topic.icon} className="text-title-lg text-light-primary" />
              <h2 className="flex-1 font-headline text-title-sm text-light-on-surface">{topic.title}</h2>
              <Icon name="chevron_right" className="text-light-on-surface-variant transition-transform group-open:rotate-90" />
            </summary>
            <ul className="flex list-disc flex-col gap-gutter-sm px-gutter-lg pb-gutter-lg pl-10 font-body text-body-md text-light-on-surface-variant">
              {topic.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}
