
"use client";

import { useState } from "react";

type UploadedImage = {
  name: string;
  dataUrl: string;
};

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  // Kompres gambar agar proses upload lebih ringan
  async function compressImage(file: File): Promise<string> {
    const bitmap = await createImageBitmap(file);

    const maxSize = 1200;
    const scale = Math.min(
      1,
      maxSize / Math.max(bitmap.width, bitmap.height)
    );

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      bitmap.close();
      throw new Error("Gagal memproses gambar.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    bitmap.close();

    return canvas.toDataURL("image/jpeg", 0.75);
  }

  // Upload maksimal 5 gambar
  async function handleImages(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files || []);

    if (files.length > 5) {
      setError("Maksimal upload 5 gambar.");
      e.target.value = "";
      return;
    }

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    try {
      setError("");

      const uploaded: UploadedImage[] = [];

      for (const file of files) {
        if (!allowed.includes(file.type)) {
          throw new Error("Format gambar harus JPG, PNG, atau WEBP.");
        }

        if (file.size > 10 * 1024 * 1024) {
          throw new Error("Ukuran setiap gambar maksimal 10 MB.");
        }

        const dataUrl = await compressImage(file);

        uploaded.push({
          name: file.name,
          dataUrl,
        });
      }

      setImages(uploaded);
      setResult("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengupload gambar."
      );
    }

    e.target.value = "";
  }

  // Membuat landing page dengan Gemini
  async function generateLandingPage() {
    if (!prompt.trim()) {
      setError("Silakan isi deskripsi bisnis Anda.");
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
        body: JSON.stringify({
          prompt,
          images: images.map((image) => ({
            mimeType: "image/jpeg",
            data: image.dataUrl.split(",")[1],
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Gagal membuat landing page.");
      }

      let html = data.html || "";

      // Masukkan gambar ke dalam HTML
      images.forEach((image, index) => {
        const placeholder = `{{IMAGE_${index + 1}}}`;
        html = html.split(placeholder).join(image.dataUrl);
      });

      setResult(html);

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

  // Download satu file HTML dengan gambar tertanam
  function downloadHtml() {
    if (!result) return;

    const blob = new Blob([result], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "landing-page-aiproumkm.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Buka HTML melalui domain Vercel
  function openInNewTab() {
    if (!result) return;

    const form = document.createElement("form");

    form.method = "POST";
    form.action = "/api/preview";
    form.target = "_blank";

    const input = document.createElement("input");

    input.type = "hidden";
    input.name = "html";
    input.value = result;

    form.appendChild(input);
    document.body.appendChild(form);

    form.submit();
    form.remove();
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
            Tuliskan bisnis Anda dan upload foto produk.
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
            placeholder="Contoh: Saya memiliki bengkel mobil yang melayani Toyota, Daihatsu, Ford dan Mitsubishi..."
            className="min-h-40 w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-white outline-none focus:border-emerald-500"
          />

          <label className="mb-3 mt-8 block font-semibold">
            Upload Gambar Bisnis (Maksimal 5)
          </label>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleImages}
            className="w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-500 file:px-4 file:py-3 file:font-bold file:text-white"
          />

          <p className="mt-2 text-xs text-slate-400">
            Format JPG, PNG, WEBP. Maksimal 5 gambar.
            Gambar akan dikompres otomatis.
          </p>

          <p className="mt-2 text-sm text-emerald-400">
            {images.length} dari 5 gambar dipilih.
          </p>

          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {images.map((image, index) => (
                <div key={index}>
                  <img
                    src={image.dataUrl}
                    alt={image.name}
                    className="h-28 w-full rounded-lg border border-slate-700 object-cover"
                  />
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {image.name}
                  </p>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={generateLandingPage}
            disabled={loading}
            className="mt-6 w-full rounded-xl bg-emerald-500 px-6 py-4 font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50"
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

            <h3 className="mb-5 text-2xl font-bold">
              Hasil Landing Page Anda
            </h3>

            <div className="mb-5 flex flex-wrap gap-3">

              <button
                onClick={downloadHtml}
                className="rounded-lg bg-emerald-500 px-6 py-3 font-bold text-white hover:bg-emerald-600"
              >
                Download HTML ↓
              </button>

              <button
                onClick={openInNewTab}
                className="rounded-lg border border-emerald-500 px-6 py-3 font-bold text-emerald-400 hover:bg-emerald-900"
              >
                Buka Landing Page ↗
              </button>

            </div>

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
