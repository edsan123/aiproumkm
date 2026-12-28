
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { prompt, images = [] } = await request.json();

    if (!prompt || !prompt.trim()) {
      return NextResponse.json(
        { error: "Deskripsi bisnis harus diisi." },
        { status: 400 }
      );
    }

    if (!Array.isArray(images) || images.length > 5) {
      return NextResponse.json(
        { error: "Maksimal 5 gambar." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY belum tersedia." },
        { status: 500 }
      );
    }

    const imageParts = images.map((image: {
      mimeType: string;
      data: string;
    }) => ({
      inline_data: {
        mime_type: image.mimeType,
        data: image.data,
      },
    }));

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: `
Anda adalah ahli pembuat landing page profesional.

Buat website bisnis lengkap dalam HTML.
Gunakan CSS internal.
Desain harus modern, responsif dan menarik.

Sertakan:
1. Headline yang menarik.
2. Deskripsi bisnis.
3. Daftar produk atau layanan.
4. Keunggulan bisnis.
5. Galeri gambar.
6. Call to action.
7. Tombol WhatsApp.

Jika pengguna mengirim gambar, gunakan gambar
tersebut sesuai urutan yang diterima.

Gunakan placeholder gambar berikut:
{{IMAGE_1}}
{{IMAGE_2}}
{{IMAGE_3}}
{{IMAGE_4}}
{{IMAGE_5}}

Hanya gunakan placeholder sesuai jumlah gambar
yang tersedia.

Gunakan placeholder tersebut sebagai nilai src
pada elemen img.

Kembalikan hanya kode HTML lengkap.
Jangan gunakan markdown atau penjelasan tambahan.
`
              }
            ]
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: prompt,
                },
                ...imageParts,
              ],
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
      .join("");

    if (!html) {
      return NextResponse.json(
        { error: "AI tidak menghasilkan landing page." },
        { status: 500 }
      );
    }

    html = html
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    return NextResponse.json({
      html,
      success: true,
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
