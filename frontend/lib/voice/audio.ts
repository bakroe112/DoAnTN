export const VAD_SAMPLE_RATE = 16000;

function writeString(view: DataView, offset: number, value: string) {
    for (let i = 0; i < value.length; i++) {
        view.setUint8(offset + i, value.charCodeAt(i));
    }
}

export function float32ToWavBlob(samples: Float32Array, sampleRate = VAD_SAMPLE_RATE): Blob {
    const bytesPerSample = 2;
    const dataSize = samples.length * bytesPerSample;

    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeString(view, 8, "WAVE");
    writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * bytesPerSample, true);
    view.setUint16(32, bytesPerSample, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, "data");
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
        const sample = Math.max(-1, Math.min(1, samples[i]));
        const pcm = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        view.setInt16(offset, pcm, true);
        offset += 2;
    }

    return new Blob([buffer], { type: "audio/wav" });
}

export function calculateRms(samples: Float32Array): number {
    if (!samples.length) return 0;

    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
        sum += samples[i] * samples[i];
    }

    return Math.sqrt(sum / samples.length);
}

export function isAudioTooQuiet(samples: Float32Array): boolean {
    if (samples.length < VAD_SAMPLE_RATE * 0.25) return true;
    return calculateRms(samples) < 0.002;
}