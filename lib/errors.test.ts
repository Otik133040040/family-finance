import { describe, expect, it } from "vitest";
import { z } from "zod";

import { authErrorMessage, dbErrorMessage, fail, fromZodError, GENERIC_ERROR, ok } from "./errors";

describe("authErrorMessage", () => {
  it("memetakan kode error Supabase Auth", () => {
    expect(authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe(
      "Email atau password salah",
    );
    expect(authErrorMessage({ code: "user_already_exists" })).toBe("Email sudah terdaftar");
    expect(authErrorMessage({ code: "otp_expired" })).toBe("Tautan sudah tidak berlaku, minta tautan baru");
  });

  it("memakai pesan dan status jika tanpa kode", () => {
    expect(authErrorMessage({ message: "Invalid login credentials" })).toBe("Email atau password salah");
    expect(authErrorMessage({ message: "User already registered" })).toBe("Email sudah terdaftar");
    expect(authErrorMessage({ status: 429 })).toMatch(/Terlalu banyak/);
  });

  it("fallback ke pesan umum", () => {
    expect(authErrorMessage(new Error("boom"))).toBe(GENERIC_ERROR);
    expect(authErrorMessage(null)).toBe(GENERIC_ERROR);
  });
});

describe("dbErrorMessage", () => {
  it("meneruskan raise exception (P0001)", () => {
    expect(dbErrorMessage({ code: "P0001", message: "Kode undangan tidak ditemukan" })).toBe(
      "Kode undangan tidak ditemukan",
    );
  });

  it("memetakan constraint berdasarkan nama", () => {
    expect(
      dbErrorMessage({
        code: "23503",
        message:
          'update or delete on table "members" violates foreign key constraint "transactions_member_id_fkey" on table "transactions"',
      }),
    ).toBe("Anggota ini sudah punya transaksi dan tidak bisa dihapus");
    expect(
      dbErrorMessage({
        code: "23505",
        message: 'duplicate key value violates unique constraint "budgets_category_id_month_key"',
      }),
    ).toBe("Anggaran kategori ini untuk bulan tersebut sudah ada");
    expect(
      dbErrorMessage({
        code: "23514",
        message: 'new row for relation "families" violates check constraint "families_allocation_valid"',
      }),
    ).toBe("Total persen alokasi harus 100%");
  });

  it("memetakan kode Postgres umum", () => {
    expect(dbErrorMessage({ code: "23505", message: 'violates unique constraint "x_key"' })).toBe("Data ini sudah ada");
    expect(dbErrorMessage({ code: "42501", message: "new row violates row-level security policy" })).toBe(
      "Anda tidak punya akses untuk melakukan ini",
    );
    expect(dbErrorMessage({ code: "PGRST116" })).toBe("Data tidak ditemukan");
    expect(dbErrorMessage({ message: "x" })).toBe(GENERIC_ERROR);
  });
});

describe("ActionResult", () => {
  it("ok dan fail", () => {
    expect(ok()).toEqual({ ok: true, data: undefined });
    expect(ok(5)).toEqual({ ok: true, data: 5 });
    expect(fail("x")).toEqual({ ok: false, error: "x" });
  });

  it("fromZodError mengumpulkan pesan per kolom", () => {
    const schema = z.object({ name: z.string().min(1, "Nama wajib diisi"), amount: z.number().positive("Harus > 0") });
    const parsed = schema.safeParse({ name: "", amount: -1 });
    expect(parsed.success).toBe(false);
    if (parsed.success) return;
    const result = fromZodError(parsed.error);
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { name: ["Nama wajib diisi"], amount: ["Harus > 0"] },
    });
  });
});
