import { float32ToWavBlob } from "./audio";

async function getErrorMessage(response: Response): Promise<string> {
    try {
        const data = await response.json();
        return data.error || "Request failed";
    } catch {
        return "Request failed";
    }
}

export async function transcribeSpeech(audio: Float32Array, signal?: AbortSignal): Promise<string> {
    const wav = float32ToWavBlob(audio);

    const formData = new FormData();
    formData.append("file", wav, "speech.wav");

    const response = await fetch("/api/voice/stt", {
        method: "POST",
        body: formData,
        signal,
    });

    if (!response.ok) {
        throw new Error(await getErrorMessage(response));
    }

    const data = (await response.json()) as { text?: string };
    return data.text?.trim() ?? "";
}

export async function synthesizeSpeech(text: string, signal?: AbortSignal): Promise<Blob> {
    const response = await fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal,
    });

    if (!response.ok) {
        throw new Error(await getErrorMessage(response));
    }

    return response.blob();
}