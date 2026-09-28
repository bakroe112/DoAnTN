import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const text = typeof body.text === "string" ? body.text.trim() : "";

        if (!text) {
            return NextResponse.json({ error: "Text is required" }, { status: 400 });
        }

        if (text.length > 4500) {
            return NextResponse.json({ error: "Text is too long" }, { status: 400 });
        }

        const apiKey = process.env.ZALO_API_KEY;
        const apiUrl = process.env.ZALO_API_URL;

        if (!apiKey || !apiUrl) {
            console.error("ZALO_API_KEY || ZALO_API_URL is not set");
            return NextResponse.json({ error: "TTS service is not configured" }, { status: 500 });
        }

        // Step 1: Request synthesis — Zalo returns a URL to the audio file
        const synthesizeRes = await fetch(apiUrl, {
            method: "POST",
            headers: {
                apikey: apiKey,
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({ input: text, speed: "1.2" }),
        });

        if (!synthesizeRes.ok) {
            const errText = await synthesizeRes.text();
            console.error("Zalo TTS synthesis error:", synthesizeRes.status, errText);
            return NextResponse.json({ error: "TTS synthesis failed" }, { status: 502 });
        }

        const synthesizeData = await synthesizeRes.json();
        const audioUrl: string | undefined = synthesizeData?.data?.url;
        if (!audioUrl) {
            console.error("Zalo TTS returned no audio URL:", synthesizeData);
            return NextResponse.json({ error: "TTS returned no audio URL" }, { status: 500 });
        }

        // Step 2: Download the audio file from the returned URL
        const audioRes = await fetch(audioUrl);

        if (!audioRes.ok) {
            console.error("Failed to download audio from Zalo:", audioRes.status);
            return NextResponse.json({ error: "Failed to download audio" }, { status: 502 });
        }

        const audioBuffer = await audioRes.arrayBuffer();

        return new Response(audioBuffer, {
            status: 200,
            headers: {
                "Content-Type": "audio/wav",
                "Cache-Control": "no-store",
            },
        });
    } catch (error) {
        console.error("TTS error:", error);
        return NextResponse.json({ error: "Unable to synthesize speech" }, { status: 500 });
    }
}
