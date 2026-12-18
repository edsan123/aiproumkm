
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { prompt } = await request.json();

    if (!prompt || !prompt.trim()) {
      return NextResponse.json(
        { error: "Deskripsi bisnis harus diisi." },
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

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "Anda adalah ahli pembuat landing page profesional. Buat landing page bisnis dalam HTML lengkap, responsif, menarik, menggunakan CSS internal. Sertakan headline, deskripsi, layanan, keunggulan, dan CTA. Kembalikan hanya kode HTML tanpa markdown."
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 8192
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error?.message || "Gagal menghubungi Gemini API." },
        { status: response.status }
      );
    }

    const html = data.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text || "")
      .join("");

    if (!html) {
      return NextResponse.json(
        { error: "AI tidak menghasilkan landing page." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      html,
      success: true
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
