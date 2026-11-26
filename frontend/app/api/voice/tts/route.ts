import { NextResponse } from "next/server";

export const runtime = "nodejs";
const TTS_ERROR = "Không thể tạo âm thanh cho câu trả lời. Vui lòng thử lại.";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const text = typeof body.text === "string" ? body.text.trim() : "";

        if (!text) {
            return NextResponse.json({ error: "Vui lòng cung cấp nội dung cần đọc." }, { status: 400 });
        }

        if (text.length > 4500) {
            return NextResponse.json({ error: "Nội dung cần đọc không được quá 4.500 ký tự." }, { status: 400 });
        }

        const apiKey = process.env.ZALO_API_KEY;
        const apiUrl = process.env.ZALO_API_URL;

        if (!apiKey || !apiUrl) {
            return NextResponse.json({ error: TTS_ERROR }, { status: 500 });
        }

        // Step 1: Request synthesis - Zalo returns a URL to the audio file
        const synthesizeRes = await fetch(apiUrl, {
            method: "POST",
            headers: {
                apikey: apiKey,
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({ input: text, speed: "1.2" }),
        });

        if (!synthesizeRes.ok) {
            return NextResponse.json({ error: TTS_ERROR }, { status: 502 });
        }

        const synthesizeData = await synthesizeRes.json();
        const audioUrl: string | undefined = synthesizeData?.data?.url;
        if (!audioUrl) {
            return NextResponse.json({ error: TTS_ERROR }, { status: 500 });
        }

        // Step 2: Download the audio file from the returned URL
        // retry 4 times each time delay 600ms - it work dont touch this or it wont download the file
        const MAX_RETRIES = 4;
        const RETRY_DELAY_MS = 600;

        let audioRes: Response | null = null;
        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            const res = await fetch(audioUrl, {
                method: "GET",
                redirect: "follow",
                headers: {
                    "Accept": "audio/wav,audio/*,*/*",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
                    "Referer": "https://zalo.ai/",
                },
                cache: "no-store",
            });


            if (res.ok) {
                audioRes = res;
                break;
            }

            await res.body?.cancel().catch(() => undefined);

            if (attempt < MAX_RETRIES) {
                await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * attempt));
            }
        }

        if (!audioRes) {
            return NextResponse.json({ error: TTS_ERROR }, { status: 502 });
        }

        const audioBuffer = await audioRes.arrayBuffer();

        return new Response(audioBuffer, {
            status: 200,
            headers: {
                "Content-Type": "audio/wav",
                "Cache-Control": "no-store",
            },
        });
    } catch {
        return NextResponse.json({ error: TTS_ERROR }, { status: 500 });
    }
}
