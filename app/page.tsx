
"use client";

import { useState } from "react";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  // Membuka hasil landing page di tab baru
  function openInNewTab() {
    if (!result) return;

    const blob = new Blob([result], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");

    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // Membuat landing page menggunakan AI Gemini
  async function generateLandingPage() {
    if (!prompt.trim()) {
      setError("Silakan masukkan deskripsi produk atau bisnis Anda.");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal membuat landing page.");
      }

      if (!data.html) {
        throw new Error("AI tidak menghasilkan landing page.");
      }

      setResult(data.html);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 px-6 py-5">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold text-emerald-400">
            AiProUMKM
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Generator Landing Page dengan Artificial Intelligence
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 py-16">
        <div className="text-center">
          <span className="rounded-full bg-emerald-900 px-4 py-2 text-sm text-emerald-300">
            AI Landing Page Builder
          </span>

          <h2 className="mt-8 text-4xl font-bold leading-tight md:text-5xl">
            Buat Landing Page Bisnis Anda
            <span className="text-emerald-400">
              {" "}Dalam Hitungan Menit
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-slate-400">
            Cukup tuliskan produk atau bisnis Anda.
            AI akan membantu membuat landing page profesional.
          </p>
        </div>

        <div className="mt-12 rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-xl">
          <label className="mb-3 block font-semibold">
            Jelaskan produk atau bisnis Anda
          </label>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Contoh: Saya menjual kopi susu kekinian dengan harga mulai Rp15.000. Target pelanggan mahasiswa dan karyawan. Buat landing page yang menarik agar pelanggan membeli melalui WhatsApp."
            className="min-h-40 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white outline-none focus:border-emerald-500"
          />

          <button
            onClick={generateLandingPage}
            disabled={loading}
            className="mt-5 w-full rounded-xl bg-emerald-500 px-6 py-4 font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50"
          >
            {loading
              ? "Sedang Membuat Landing Page..."
              : "Buat Landing Page dengan AI"}
          </button>

          {error && (
            <p className="mt-4 text-sm text-red-400">
              {error}
            </p>
          )}
        </div>

        {result && (
          <div className="mt-12">
            <button
              onClick={openInNewTab}
              className="mb-4 rounded-lg bg-emerald-500 px-6 py-3 font-bold text-white hover:bg-emerald-600"
            >
              Buka Landing Page di Tab Baru ↗
            </button>

            <h3 className="mb-4 text-2xl font-bold">
              Hasil Landing Page Anda
            </h3>

            <iframe
              title="Preview Landing Page"
              srcDoc={result}
              sandbox=""
              className="h-[800px] w-full rounded-xl border border-slate-700 bg-white"
            />
          </div>
        )}
      </section>

      <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
        © 2026 AiProUMKM. Solusi Digital untuk UMKM Indonesia.
      </footer>
    </main>
  );
}
