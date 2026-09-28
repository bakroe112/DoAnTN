import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json(
                { error: "Audio file is required" },
                { status: 400 },
            );
        }

        const sttUrl = process.env.STT_API_URL;

        if (!sttUrl) {
            return NextResponse.json(
                { error: "STT_API_URL is not configured" },
                { status: 500 },
            );
        }

        const outgoingForm = new FormData();
        outgoingForm.append("file", file, "speech.wav");

        const response = await fetch(`${sttUrl}/api/stt`, {
            method: "POST",
            body: outgoingForm,
            cache: "no-store",
        });

        const data = await response.json();

        return NextResponse.json(data, { status: response.status });
    } catch (error) {
        console.error("STT proxy error:", error);

        return NextResponse.json(
            { error: "Unable to process speech" },
            { status: 500 },
        );
    }
}
