

import { NextResponse } from "next/server";

const MODEL = "gemini-3.5-flash-lite";

const MAX_RETRIES = 3;

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const prompt = body?.prompt;

    // Validasi input
    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json(
        { success: false, error: "Deskripsi bisnis harus diisi." },
        { status: 400 }
      );
    }

    if (prompt.length > 15000) {
      return NextResponse.json(
        { success: false, error: "Deskripsi terlalu panjang. Maksimal 15.000 karakter." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "GEMINI_API_KEY belum tersedia." },
        { status: 500 }
      );
    }

    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

    const requestBody = {
      systemInstruction: {
        parts: [{
          text: `Anda adalah ahli pembuat landing page profesional.

Buat landing page bisnis menggunakan HTML5 lengkap.

Ketentuan:
1. Gunakan Bootstrap 5 melalui CDN.
2. Gunakan Font Awesome.
3. Gunakan CSS internal.
4. Gunakan JavaScript jika diperlukan.
5. Desain modern, profesional dan responsif.
6. Gunakan gambar Unsplash yang relevan.
7. Buat headline yang menarik.
8. Sertakan deskripsi produk atau bisnis.
9. Sertakan layanan dan keunggulan.
10. Sertakan CTA (Call To Action).
11. Gunakan copywriting pemasaran yang persuasif.
12. Pastikan tampilan cocok untuk HP, tablet dan desktop.

Kembalikan hanya kode HTML lengkap.
Jangan gunakan markdown atau penjelasan di luar HTML.`
        }]
      },
      contents: [{
        role: "user",
        parts: [{ text: prompt.trim() }]
      }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 8192
      }
    };

    let response: Response | null = null;
    let data: any = null;

    // Retry otomatis untuk gangguan sementara
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify(requestBody),
          signal: AbortSignal.timeout(90000)
        });

        data = await response.json();

        // Berhasil
        if (response.ok) break;

        // Hanya ulangi gangguan sementara
        const retryable = [429, 500, 502, 503, 504];

        if (
          !retryable.includes(response.status) ||
          attempt === MAX_RETRIES
        ) {
          break;
        }

        const retryAfter = Number(
          response.headers.get("Retry-After")
        );

        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? Math.min(retryAfter * 1000, 15000)
          : Math.min(1500 * Math.pow(2, attempt), 10000);

        await sleep(delay);

      } catch (error) {
        if (attempt === MAX_RETRIES) {
          throw error;
        }

        await sleep(Math.min(1500 * Math.pow(2, attempt), 10000));
      }
    }

    if (!response || !response.ok) {
      const status = response?.status || 503;

      console.error("Gemini API Error:", {
        status,
        message: data?.error?.message || "Tidak ada detail error"
      });

      let message = data?.error?.message || "Gagal menghubungi Gemini.";

      if (status === 429) {
        message = "Kuota atau batas permintaan Gemini tercapai. Periksa penggunaan API Anda.";
      } else if (status === 503) {
        message = "Server AI sedang sibuk. Silakan coba kembali beberapa saat lagi.";
      } else if (status === 400 || status === 404) {
        message = data?.error?.message || "Model atau format permintaan tidak valid.";
      } else if (status === 403) {
        message = "Akses API ditolak. Periksa konfigurasi API Key dan izin proyek.";
      }

      return NextResponse.json(
        { success: false, error: message },
        { status: [400, 403, 404, 429].includes(status) ? status : 503 }
      );
    }

    // Ambil hasil HTML
    const candidate = data?.candidates?.[0];

    let html = candidate?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("")
      .trim();

    if (!html) {
      return NextResponse.json(
        {
          success: false,
          error: "AI tidak menghasilkan HTML. Silakan coba lagi."
        },
        { status: 500 }
      );
    }

    // Bersihkan markdown fence jika muncul
    html = html
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    if (!html.toLowerCase().includes("<html")) {
      return NextResponse.json(
        {
          success: false,
          error: "Hasil AI bukan dokumen HTML lengkap."
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      html,
      model: MODEL
    });

  } catch (error) {
    console.error("Server Error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Terjadi kesalahan server atau koneksi timeout. Silakan coba lagi."
      },
      { status: 500 }
    );
  }
}
