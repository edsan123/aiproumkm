
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const html = formData.get("html");

    if (typeof html !== "string" || !html.trim()) {
      return new Response("Landing page tidak ditemukan.", {
        status: 400,
      });
    }

    if (html.length > 4_000_000) {
      return new Response("Ukuran HTML terlalu besar.", {
        status: 413,
      });
    }

    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });

  } catch (error) {
    console.error("Preview Error:", error);

    return new Response("Gagal membuka landing page.", {
      status: 500,
    });
  }
}
