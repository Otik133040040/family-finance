"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { HISTORY_MAX_MESSAGES, QUESTION_MAX_CHARS, QUICK_QUESTIONS } from "@/lib/ai/limits";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };
type Status = { isOwner: boolean; enabled: boolean; dailyLimit: number | null; usedToday: number };
type Problem = { text: string; settings: boolean };

/** Teks tebal (**x**) dan butir daftar ("- x") dari jawaban AI; selebihnya teks biasa, tanpa HTML mentah. */
function Answer({ text }: { text: string }) {
  const bold = (line: string) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
    );
  return (
    <div className="flex flex-col gap-gutter-xs">
      {text.split("\n").map((line, i) => {
        const item = /^\s*[-*•]\s+(.*)$/.exec(line);
        if (item) {
          return (
            <p key={i} className="flex gap-gutter-sm pl-gutter-sm">
              <span aria-hidden>•</span>
              <span>{bold(item[1] ?? "")}</span>
            </p>
          );
        }
        return line.trim() ? <p key={i}>{bold(line)}</p> : null;
      })}
    </div>
  );
}

export function ChatDialog({ onClose }: { onClose: () => void }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/ai/tanya", { signal: controller.signal })
      .then((r) => r.json())
      .then((json: { ok: boolean } & Partial<Status>) => {
        if (json.ok) setStatus({ isOwner: !!json.isOwner, enabled: !!json.enabled, dailyLimit: json.dailyLimit ?? null, usedToday: json.usedToday ?? 0 });
        else setProblem({ text: "Sesi sudah berakhir. Silakan masuk lagi", settings: false });
      })
      .catch((e: unknown) => {
        if (!(e instanceof DOMException && e.name === "AbortError")) setProblem({ text: "Tidak bisa terhubung. Periksa koneksi internet.", settings: false });
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, pending, problem]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || pending) return;
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setProblem(null);
    setPending(true);
    try {
      const response = await fetch("/ai/tanya", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-HISTORY_MAX_MESSAGES) }),
      });
      const json = (await response.json()) as { ok: boolean; answer?: string; error?: string; settings?: boolean; usedToday?: number; dailyLimit?: number | null };
      if (json.ok && json.answer) {
        setMessages([...next, { role: "assistant", content: json.answer }]);
        setStatus((s) => (s ? { ...s, usedToday: json.usedToday ?? s.usedToday, dailyLimit: json.dailyLimit === undefined ? s.dailyLimit : json.dailyLimit } : s));
      } else {
        setProblem({ text: json.error ?? "Terjadi masalah saat bertanya ke AI. Coba lagi nanti.", settings: !!json.settings });
      }
    } catch {
      setProblem({ text: "Tidak bisa terhubung ke layanan AI. Periksa koneksi internet lalu coba lagi.", settings: false });
    } finally {
      setPending(false);
    }
  };

  const disabled = status !== null && !status.enabled;

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="h-[92dvh] max-h-[92dvh] bg-light-surface-container-lowest sm:h-[80dvh] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-title-lg">Tanya AI</DialogTitle>
          <DialogDescription>Asisten untuk keuangan keluarga dan cara memakai aplikasi ini.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-gutter-md">
          {status === null && !problem && <p className="font-body text-body-md text-light-on-surface-variant">Memuat…</p>}

          {disabled && (
            <div className="rounded-md bg-light-surface-container-low p-gutter-md font-body text-body-md text-light-on-surface">
              {status.isOwner ? (
                <>
                  AI belum diaktifkan.{" "}
                  <Link href="/pengaturan/ai" onClick={onClose} className="font-label text-light-primary underline">
                    Isi kunci di Pengaturan → AI
                  </Link>{" "}
                  untuk mulai bertanya.
                </>
              ) : (
                "AI belum diaktifkan. Minta pemilik keluarga mengaktifkannya di Pengaturan → AI."
              )}
            </div>
          )}

          {status?.enabled && messages.length === 0 && (
            <div className="flex flex-col gap-gutter-sm">
              <p className="font-body text-body-md text-light-on-surface-variant">Tanya apa saja soal keuangan keluarga Anda, misalnya:</p>
              <div className="flex flex-wrap gap-gutter-sm">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => ask(q)}
                    className="min-h-11 rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-xs text-left font-label text-label-md text-light-on-surface transition-colors duration-state-change hover:border-brand-teal"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[92%] rounded-lg px-gutter-md py-gutter-sm font-body text-body-md",
                  m.role === "user" ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container-low text-light-on-surface",
                )}
              >
                {m.role === "user" ? m.content : <Answer text={m.content} />}
              </div>
            </div>
          ))}

          {pending && (
            <p role="status" className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
              <Icon name="progress_activity" className="animate-spin text-[20px]" /> AI sedang menyiapkan jawaban…
            </p>
          )}

          {problem && (
            <div role="alert" className="rounded-md bg-expense-container p-gutter-md font-body text-body-md text-expense">
              {problem.text}
              {problem.settings && (
                <>
                  {" "}
                  <Link href="/pengaturan/ai" onClick={onClose} className="font-label underline">
                    Buka Pengaturan → AI
                  </Link>
                </>
              )}
            </div>
          )}
          <div ref={end} />
        </div>

        <div data-slot="form-actions" className="flex flex-col gap-gutter-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
            className="flex items-end gap-gutter-sm"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void ask(input);
                }
              }}
              rows={1}
              maxLength={QUESTION_MAX_CHARS}
              disabled={disabled || pending}
              aria-label="Pertanyaan untuk AI"
              placeholder={disabled ? "AI belum diaktifkan" : "Tulis pertanyaan…"}
              className="max-h-32 min-h-12 flex-1 resize-none rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:ring-2 focus:ring-brand-teal focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={disabled || pending || !input.trim()}
              aria-label="Kirim pertanyaan"
              className="flex size-12 shrink-0 items-center justify-center rounded-md bg-light-primary text-light-on-primary shadow-sm transition-opacity duration-state-change hover:opacity-90 disabled:opacity-50"
            >
              <Icon name="send" />
            </button>
          </form>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Saran umum dari AI bisa keliru; bukan nasihat keuangan resmi.
            {status?.enabled && ` Hari ini: ${status.usedToday}${status.dailyLimit !== null ? ` dari ${status.dailyLimit}` : ""} pertanyaan.`}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
