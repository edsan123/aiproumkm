
"use client";

import { useState } from "react";

type UploadedImage = {
  name: string;
  dataUrl: string;
  mimeType: string;
};

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Gagal membaca gambar."));
    reader.readAsDataURL(blob);
  });
}

// Kompres gambar menjadi WebP agar lebih ringan
async function compressImage(file: File): Promise<UploadedImage> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Gunakan gambar JPG, PNG, atau WEBP.");
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Ukuran gambar maksimal 10 MB sebelum kompresi.");
  }

  const bitmap = await createImageBitmap(file);

  const scale = Math.min(
    1,
    1200 / Math.max(bitmap.width, bitmap.height)
  );

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");

  if (!context) {
    bitmap.close();
    throw new Error("Tidak dapat memproses gambar.");
  }

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let compressedBlob: Blob | null = null;

  for (const quality of [0.82, 0.72, 0.62, 0.52]) {
    compressedBlob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/webp", quality);
    });

    if (compressedBlob && compressedBlob.size <= 450 * 1024) {
      break;
    }
  }

  if (!compressedBlob || compressedBlob.size > 450 * 1024) {
    throw new Error("Gambar terlalu besar. Coba gambar yang lebih kecil.");
  }

  return {
    name: file.name,
    dataUrl: await blobToDataUrl(compressedBlob),
    mimeType: "image/webp",
  };
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);

  async function handleImageChange(files: FileList | null) {
    if (!files || files.length === 0) return;

    const selected = Array.from(files);

    if (images.length + selected.length > 5) {
      setError("Maksimal 5 gambar. Hapus gambar sebelumnya jika ingin mengganti.");
      return;
    }

    setError("");

    try {
      const compressed: UploadedImage[] = [];

      for (const file of selected) {
        compressed.push(await compressImage(file));
      }

      setImages((previous) => [...previous, ...compressed]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunggah gambar."
      );
    }
  }

  function removeImage(index: number) {
    setImages((previous) => previous.filter((_, i) => i !== index));
  }

  async function generateLandingPage() {
    if (!prompt.trim()) {
      setError("Silakan masukkan deskripsi bisnis Anda.");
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
          images,
        }),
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
        err instanceof Error ? err.message : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  }

  function downloadHTML() {
    if (!result) return;

    const blob = new Blob([result], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "landing-page.html";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

 

function openInNewTab() {
  if (!result) {
    setError("Belum ada landing page yang dihasilkan.");
    return;
  }

  try {
    localStorage.setItem("aiproumkm_preview_html", result);

    const newTab = window.open("/preview", "_blank");

    if (!newTab) {
      setError("Popup diblokir. Izinkan popup untuk AiProUMKM.");
    }
  } catch {
    setError("Gagal menyimpan preview.");
  }
}


  newWindow.opener = null;

  newWindow.document.open();
  newWindow.document.write(result);
  newWindow.document.close();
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

          <div className="mt-6">
            <label className="mb-3 block font-semibold">
              Upload Gambar Bisnis (Maksimal 5)
            </label>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={loading || images.length >= 5}
              onChange={(e) => {
                handleImageChange(e.target.files);
                e.currentTarget.value = "";
              }}
              className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-500 file:px-4 file:py-3 file:font-semibold file:text-white hover:file:bg-emerald-600"
            />

            <p className="mt-2 text-xs text-slate-400">
              JPG, PNG, WEBP. Maksimal 5 gambar.
              Gambar dikompres otomatis.
            </p>

            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {images.map((image, index) => (
                  <div key={`${image.name}-${index}`} className="relative">
                    <img
                      src={image.dataUrl}
                      alt={image.name}
                      className="h-28 w-full rounded-lg border border-slate-700 object-cover"
                    />

                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      disabled={loading}
                      className="absolute right-1 top-1 rounded-full bg-red-600 px-2 py-1 text-xs font-bold text-white"
                    >
                      X
                    </button>

                    <p className="mt-1 truncate text-xs text-slate-400">
                      {image.name}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-2 text-xs text-emerald-400">
              {images.length} dari 5 gambar dipilih.
            </p>
          </div>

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

            <h3 className="mb-4 text-2xl font-bold">
              Hasil Landing Page Anda
            </h3>

            <div className="mb-5 flex flex-wrap gap-3">
              <button
                onClick={downloadHTML}
                className="rounded-lg bg-emerald-500 px-5 py-3 font-bold text-white hover:bg-emerald-600"
              >
                Download HTML ↓
              </button>

              <button
                onClick={openInNewTab}
                className="rounded-lg border border-emerald-500 px-5 py-3 font-bold text-emerald-400 hover:bg-emerald-900"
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
