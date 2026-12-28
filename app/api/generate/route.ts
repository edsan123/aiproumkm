
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type UploadedImage = {
  name: string;
  dataUrl: string;
  mimeType: string;
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

export async function POST(request: Request) {
  try {
    const { prompt, images = [] } = await request.json();

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { error: "Deskripsi bisnis harus diisi." },
        { status: 400 }
      );
    }

    if (!Array.isArray(images) || images.length > 5) {
      return NextResponse.json(
        { error: "Maksimal 5 gambar diperbolehkan." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY belum tersedia di Vercel." },
        { status: 500 }
      );
    }

    const model = "gemini-3.5-flash-lite";

    const parts: Array<Record<string, unknown>> = [];

    // Instruksi untuk membuat landing page
    parts.push({
      text: `
Anda adalah ahli desain website dan landing page profesional.

Buat landing page bisnis berdasarkan deskripsi berikut:

${prompt}

ATURAN DESAIN:
1. Buat HTML lengkap, mulai dari <!DOCTYPE html>.
2. Gunakan CSS internal di dalam tag <style>.
3. Desain profesional, modern, responsif untuk HP dan desktop.
4. Gunakan warna dan gaya sesuai karakter bisnis.
5. Sertakan headline, deskripsi, layanan, keunggulan,
   testimoni contoh yang diberi label ilustrasi, dan CTA.
6. Gunakan tombol WhatsApp jika relevan.
7. Jangan menggunakan framework eksternal.
8. Jangan menggunakan gambar dari Unsplash atau URL luar.
9. Gunakan gambar yang diberikan sebagai input.
10. Jangan mengarang alamat, nomor telepon, harga,
    sertifikasi, atau testimoni nyata.

ATURAN GAMBAR:
${images.length > 0
  ? images.map((_: UploadedImage, i: number) =>
      `Gambar ${i + 1} wajib digunakan dengan format src="{{IMAGE_${i + 1}}}".`
    ).join("\n")
  : "Tidak ada gambar yang diunggah. Buat desain tanpa gambar eksternal."}

PENTING:
- Gunakan placeholder gambar persis seperti instruksi.
- Jangan mengubah nama placeholder.
- Hasil harus berupa HTML lengkap.
- Kembalikan kode HTML saja tanpa Markdown.
      `,
    });

    // Validasi dan kirim gambar ke Gemini
    for (const image of images as UploadedImage[]) {
      if (
        !image.dataUrl ||
        !["image/webp", "image/png", "image/jpeg"].includes(image.mimeType)
      ) {
        return NextResponse.json(
          { error: "Format gambar tidak valid." },
          { status: 400 }
        );
      }

      const prefix = `data:${image.mimeType};base64,`;

      if (!image.dataUrl.startsWith(prefix)) {
        return NextResponse.json(
          { error: "Data gambar tidak valid." },
          { status: 400 }
        );
      }

      const base64 = image.dataUrl.slice(prefix.length);

      if (
        !/^[A-Za-z0-9+/]*={0,2}$/.test(base64) ||
        base64.length > 700000
      ) {
        return NextResponse.json(
          { error: "Ukuran atau isi gambar tidak valid." },
          { status: 400 }
        );
      }

      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: base64,
        },
      });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts,
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192,
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API:", data);

      return NextResponse.json(
        {
          error:
            data.error?.message ||
            "Gagal menghubungi Gemini API.",
        },
        { status: response.status }
      );
    }

    let html = data.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();

    if (!html) {
      return NextResponse.json(
        { error: "Gemini tidak menghasilkan HTML." },
        { status: 500 }
      );
    }

    // Bersihkan Markdown jika AI masih menggunakannya
    html = html
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    // Tanamkan gambar Base64 ke dalam HTML
    const unusedImages: string[] = [];

    (images as UploadedImage[]).forEach((image, index) => {
      const placeholder = `{{IMAGE_${index + 1}}}`;

      if (html.includes(placeholder)) {
        html = html.split(placeholder).join(image.dataUrl);
      } else {
        unusedImages.push(
          `<img src="${image.dataUrl}" alt="${escapeHtml(image.name)}" loading="lazy">`
        );
      }
    });

    // Jika AI tidak memakai semua gambar, tambahkan galeri otomatis
    if (unusedImages.length > 0) {
      const gallery = `
        <section style="padding:50px 20px;background:#f8fafc;text-align:center">
          <h2 style="margin-bottom:25px">Galeri Produk dan Bisnis</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;max-width:1100px;margin:auto">
            ${unusedImages.map(
              (img) => `
                <div style="overflow:hidden;border-radius:12px">
                  ${img.replace(
                    'loading="lazy"',
                    'style="width:100%;height:250px;object-fit:cover" loading="lazy"'
                  )}
                </div>
              `
            ).join("")}
          </div>
        </section>
      `;

      if (html.includes("</body>")) {
        html = html.replace("</body>", `${gallery}</body>`);
      } else {
        html += gallery;
      }
    }

    return NextResponse.json({
      success: true,
      html,
    });

  } catch (error) {
    console.error("Generate API Error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
