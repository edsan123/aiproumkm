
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

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY belum tersedia." },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          messages: [
            {
              role: "system",
              content:
                "Anda adalah ahli pembuat landing page profesional. Buat landing page bisnis dalam HTML lengkap, menarik, responsif, menggunakan CSS internal. Sertakan headline, deskripsi, layanan, keunggulan, dan CTA. Kembalikan hanya kode HTML tanpa markdown.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.7,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            data.error?.message || "Gagal menghubungi OpenAI API.",
        },
        { status: response.status }
      );
    }

    const html = data.choices?.[0]?.message?.content;

    if (!html) {
      return NextResponse.json(
        { error: "AI tidak menghasilkan landing page." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      html,
      result: html,
      success: true,
    });
  } catch (error) {
    console.error("Generate API error:", error);

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
