import type { Metadata } from "next";

import { AiSettingsForm } from "@/components/ai/ai-settings-form";
import { PageHeader } from "@/components/layout/page-header";
import { SettingsCard } from "@/components/settings/settings-card";
import { PROVIDER_META, TIER_META } from "@/lib/ai/models";
import { getAiStatus } from "@/lib/queries/ai";

export const metadata: Metadata = { title: "Tanya AI" };

const link = "font-label text-light-primary underline";

export default async function AiSettingsPage() {
  const status = await getAiStatus();

  return (
    <>
      <PageHeader
        title="Tanya AI"
        description={
          status.isOwner
            ? "Asisten yang menjawab pertanyaan soal keuangan keluarga, memakai kunci AI milik Anda."
            : "Hanya pemilik keluarga yang bisa mengatur AI."
        }
      />

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-2">
        <div className="flex flex-col gap-gutter-lg">
          {!status.serverReady && (
            <p role="alert" className="rounded-md bg-expense-container p-gutter-md font-body text-body-md text-expense">
              Fitur AI belum siap di server ini: rahasia enkripsi belum diatur. Hubungi pengelola aplikasi.
            </p>
          )}

          {status.isOwner ? (
            <SettingsCard title={status.enabled ? "Pengaturan AI" : "Aktifkan AI"}>
              <AiSettingsForm status={status} />
            </SettingsCard>
          ) : (
            <SettingsCard title="Status">
              <p className="font-body text-body-md text-light-on-surface">
                {status.enabled
                  ? `AI aktif (${PROVIDER_META[status.provider ?? "gemini"].label}, ${TIER_META[status.tier ?? "hemat"].label}). Dipakai hari ini: ${status.usedToday}${status.dailyLimit !== null ? ` dari ${status.dailyLimit}` : ""} pertanyaan.`
                  : "AI belum diaktifkan. Minta pemilik keluarga mengaktifkannya di sini."}
              </p>
            </SettingsCard>
          )}
        </div>

        <div className="flex flex-col gap-gutter-lg">
          <SettingsCard title="Cara mendapat kunci">
            <div className="flex flex-col gap-gutter-md font-body text-body-md text-light-on-surface">
              <p>
                Kunci API adalah kata sandi khusus agar aplikasi bisa memakai AI atas nama Anda. Langganan chat seperti Gemini Plus atau
                ChatGPT Plus <strong>tidak</strong> memberi kunci API; kunci dibuat terpisah.
              </p>
              <div>
                <p className="font-label text-label-lg">Google Gemini</p>
                <p className="text-light-on-surface-variant">
                  Buka{" "}
                  <a href={PROVIDER_META.gemini.keyUrl} target="_blank" rel="noopener noreferrer" className={link}>
                    {PROVIDER_META.gemini.keySite}
                  </a>
                  , masuk dengan akun Google, pilih &ldquo;Get API key&rdquo;. Gratis dengan batas jatah; bisa dihubungkan ke penagihan
                  bila butuh lebih banyak.
                </p>
              </div>
              <div>
                <p className="font-label text-label-lg">OpenAI (GPT)</p>
                <p className="text-light-on-surface-variant">
                  Buka{" "}
                  <a href={PROVIDER_META.openai.keyUrl} target="_blank" rel="noopener noreferrer" className={link}>
                    {PROVIDER_META.openai.keySite}
                  </a>
                  , buat kunci baru. Berbayar sesuai pemakaian; isi saldo dulu di akun OpenAI.
                </p>
              </div>
              <p className="text-body-sm text-light-on-surface-variant">Harga dan jatah bisa berubah; cek di situs penyedia.</p>
            </div>
          </SettingsCard>

          <SettingsCard title="Data apa yang dikirim?">
            <ul className="flex list-disc flex-col gap-gutter-xs pl-gutter-lg font-body text-body-md text-light-on-surface">
              <li>Hanya saat seseorang bertanya. Tidak ada yang dikirim di latar belakang.</li>
              <li>Hanya data yang dibutuhkan untuk menjawab pertanyaan itu (mis. ringkasan bulan, anggaran, atau beberapa transaksi), bukan seluruh data keluarga.</li>
              <li>AI hanya membaca. Ia tidak bisa mencatat, mengubah, atau menghapus data.</li>
              <li>Kunci disimpan terenkripsi dan tidak pernah dikirim ke browser. Isi percakapan tidak disimpan oleh aplikasi.</li>
              <li>
                Pada paket gratis Google, data yang dikirim bisa dipakai Google untuk memperbaiki produknya. Paket berbayar umumnya tidak.
                Baca kebijakan penyedia sebelum memakainya untuk data keluarga.
              </li>
            </ul>
          </SettingsCard>
        </div>
      </div>
    </>
  );
}
