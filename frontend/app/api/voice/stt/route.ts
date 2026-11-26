import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json(
                { error: "Vui lòng gửi bản ghi âm để nhận dạng." },
                { status: 400 },
            );
        }

        const sttUrl = process.env.STT_API_URL;

        if (!sttUrl) {
            return NextResponse.json(
                { error: "Dịch vụ nhận dạng giọng nói chưa sẵn sàng." },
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

        if (!response.ok) {
            const detail = response.status === 413
                ? "Đoạn ghi âm quá dài. Vui lòng thử lại với đoạn ngắn hơn."
                : response.status === 400
                  ? "Không nhận được bản ghi âm hợp lệ. Vui lòng nói lại."
                  : "Không thể nhận dạng giọng nói. Vui lòng thử lại.";
            return NextResponse.json({ detail }, { status: response.status });
        }

        const data = await response.json();
        if (typeof data?.text !== "string") {
            return NextResponse.json(
                { error: "Không thể nhận dạng giọng nói. Vui lòng thử lại." },
                { status: 502 },
            );
        }
        return NextResponse.json({ text: data.text }, { status: response.status });
    } catch {
        console.error("STT proxy could not complete the request");

        return NextResponse.json(
            { error: "Không thể nhận dạng giọng nói. Vui lòng thử lại." },
            { status: 500 },
        );
    }
}
