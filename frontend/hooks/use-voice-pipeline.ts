"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMicVAD } from "@ricky0123/vad-react";
import { transcribeSpeech, synthesizeSpeech } from "@/lib/voice/api";
import { isAudioTooQuiet } from "@/lib/voice/audio";

export type VoiceState =
    | "idle"
    | "listening"
    | "user-speaking"
    | "transcribing"
    | "thinking"
    | "ai-speaking"
    | "error";

interface UseVoicePipelineOptions {
    onTranscriptReady: (transcript: string) => Promise<string>; // Returns AI response
    onError?: (error: Error) => void;
}

export function useVoicePipeline({
    onTranscriptReady,
    onError,
}: UseVoicePipelineOptions) {
    const [state, setState] = useState<VoiceState>("idle");
    const [audioLevel, setAudioLevel] = useState(0);
    const [currentTranscript, setCurrentTranscript] = useState("");

    const audioElementRef = useRef<HTMLAudioElement | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);
    const isProcessingRef = useRef(false);

    // VAD setup — trỏ thẳng đến assets đã copy vào public/vad
    const vad = useMicVAD({
        startOnLoad: false,
        model: "v5",
        baseAssetPath: "/vad/",
        onnxWASMBasePath: "/vad/",
        positiveSpeechThreshold: 0.3, // 0-1 (xác suất bắt tiếng nói - càng nhỏ càng nhạy)
        negativeSpeechThreshold: 0.25, // 0-1 (nếu <= 0.25 đợi redemptionMs rồi dừng)
        redemptionMs: 1400, // 1.4s im lặng
        preSpeechPadMs: 800, // lấy thêm 800ms trước khi phát hiện speech
        minSpeechMs: 100, // speech phải đủ minSpeechMs mới tính là 1 speech
        submitUserSpeechOnPause: false,
        getStream: async () => {
            return navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            })
        },
        onSpeechStart: () => {
            console.log("VAD: Speech started");
            setState("user-speaking");
            setCurrentTranscript("");
        },
        onVADMisfire: async () => {
            console.log("VAD: Misfire")
            if (!isProcessingRef.current) {
                setState("listening");
            }
        },
        onSpeechEnd: async (audio) => {
            console.log("VAD: Speech ended, audio length:", audio.length);
            if (isProcessingRef.current) {
                console.log("Already processing, ignoring");
                return;
            }
            isProcessingRef.current = true;

            try {
                // Check if audio is too quiet
                if (isAudioTooQuiet(audio)) {
                    console.log("Audio too quiet, ignoring");
                    setState("listening");
                    isProcessingRef.current = false;
                    return;
                }

                setState("transcribing");
                console.log("Sending to STT...");

                // STT
                const controller = new AbortController();
                abortControllerRef.current = controller;

                const transcript = await transcribeSpeech(audio, controller.signal);
                console.log("STT result:", transcript);

                if (!transcript || transcript.length < 2) {
                    console.log("Transcript too short, ignoring");
                    setState("listening");
                    isProcessingRef.current = false;
                    return;
                }

                setCurrentTranscript(transcript);

                // Pause VAD while AI is thinking and speaking
                vad.pause();
                setState("thinking");
                console.log("Getting AI response...");

                // Get AI response
                const aiResponse = await onTranscriptReady(transcript);
                console.log("AI response received, length:", aiResponse.length);

                // TTS
                setState("ai-speaking");
                console.log("Synthesizing speech...");
                const audioBlob = await synthesizeSpeech(aiResponse, controller.signal);

                // Play audio
                console.log("Playing audio...");
                await playAudio(audioBlob);

                // Resume listening
                console.log("Resuming listening...");
                setCurrentTranscript("");
                setState("listening");
                vad.start();
            } catch (error) {
                console.error("Voice pipeline error:", error);
                if (error instanceof Error) {
                    onError?.(error);
                }
                setState("error");
                setTimeout(() => {
                    setState("listening");
                    vad.start();
                }, 2000);
            } finally {
                isProcessingRef.current = false;
                abortControllerRef.current = null;
            }
        },
        onFrameProcessed: (probs) => {
            // kiểm tra xem có âm thanh ko
            // console.log("speech:", probs.isSpeech.toFixed(3), "notSpeech:", probs.notSpeech.toFixed(3));
            setAudioLevel(probs.isSpeech);
        },
    });

    // Play audio helper
    const playAudio = useCallback((blob: Blob): Promise<void> => {
        return new Promise((resolve, reject) => {
            // receive audio from RAM
            const audio = new Audio(URL.createObjectURL(blob));
            audioElementRef.current = audio;

            // delete audio when it done
            audio.onended = () => {
                URL.revokeObjectURL(audio.src);
                audioElementRef.current = null;
                resolve();
            };

            audio.onerror = () => {
                URL.revokeObjectURL(audio.src);
                audioElementRef.current = null;
                reject(new Error("Audio playback failed"));
            };

            audio.play().catch(reject);
        });
    }, []);

    // Start/stop voice
    const toggleVoice = useCallback(() => {
        console.log("[Voice] toggleVoice — state:", state, "| vad.loading:", vad.loading, "| vad.listening:", vad.listening, "| vad.errored:", vad.errored);

        if (state === "idle") {
            setState("listening");
            vad.start()
                .then(() => console.log("[Voice] vad.start() resolved — listening:", vad.listening))
                .catch((err: Error) => {
                    console.error("[Voice] vad.start() rejected:", err);
                    setState("error");
                    onError?.(err);
                });
        } else {
            // Stop from any non-idle state
            setState("idle");
            vad.pause();
            setCurrentTranscript("");
            setAudioLevel(0);
            isProcessingRef.current = false;
            abortControllerRef.current?.abort();
            audioElementRef.current?.pause();
        }
    }, [state, vad, onError]);

    // Log VAD status changes to help debug
    useEffect(() => {
        console.log("[Voice] VAD status changed — listening:", vad.listening, "| errored:", vad.errored, "| loading:", vad.loading);
    }, [vad.listening, vad.errored, vad.loading]);

    // Cleanup on unmount
    const vadPauseRef = useRef<() => void>(() => { });

    useEffect(() => {
        vadPauseRef.current = vad.pause;
    }, [vad.pause]);

    useEffect(() => {
        return () => {
            console.log("[Voice] Cleanup on unmount");

            vadPauseRef.current();

            abortControllerRef.current?.abort();

            if (audioElementRef.current) {
                audioElementRef.current.pause();
                audioElementRef.current = null;
            }
        };
    }, []);

    return {
        state,
        audioLevel,
        currentTranscript,
        toggleVoice,
        isActive: state !== "idle",
        canToggle: state === "idle" || state === "listening" || state === "error",
    };
}
