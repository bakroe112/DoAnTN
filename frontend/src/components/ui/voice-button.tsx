import { Mic01Icon } from "@hugeicons/core-free-icons";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";

type VoiceState =
    | "idle"
    | "listening"
    | "user-speaking"
    | "transcribing"
    | "thinking"
    | "ai-speaking"
    | "error";

interface VoiceButtonProps {
    state: VoiceState;
    onClick: () => void;
    disabled?: boolean;
    className?: string;
}

export function VoiceButton({
    state,
    onClick,
    disabled,
    className,
}: VoiceButtonProps) {
    const isActive = state !== "idle" && state !== "error";
    const isProcessing =
        state === "transcribing" || state === "thinking" || state === "ai-speaking";

    return (
        <Button
            onClick={onClick}
            disabled={disabled || isProcessing}
            variant={isActive ? "default" : "secondary"}
            className={cn(
                "relative transition-all",
                isActive && "ring-2 ring-primary ring-offset-2",
                state === "listening" && "animate-pulse",
                state === "error" && "ring-2 ring-destructive",
                className
            )}
            aria-label={
                isActive ? "Tắt microphone" : "Bật microphone để nói chuyện"
            }
        >
            <HugeiconsIcon icon={Mic01Icon} className="size-4" />

            {/* Active indicator pulse */}
            {state === "user-speaking" && (
                <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-50" />
            )}
        </Button>
    );
}

function getStateLabel(state: VoiceState): string {
    switch (state) {
        case "idle":
            return "Sẵn sàng";
        case "listening":
            return "Đang lắng nghe...";
        case "user-speaking":
            return "Bạn đang nói...";
        case "transcribing":
            return "Đang nhận diện giọng nói...";
        case "thinking":
            return "AI đang suy nghĩ...";
        case "ai-speaking":
            return "AI đang trả lời...";
        case "error":
            return "Lỗi";
    }
}

interface VoiceStatusProps {
    state: VoiceState;
    transcript?: string;
    className?: string;
}

export function VoiceStatus({ state, transcript, className }: VoiceStatusProps) {
    const label = getStateLabel(state);

    return (
        <div className={cn("flex flex-col gap-2", className)}>
            <div className="flex items-center gap-2">
                {/* Status indicator dot */}
                <span
                    className={cn(
                        "size-2 rounded-full transition-colors",
                        state === "listening" && "bg-primary animate-pulse",
                        state === "user-speaking" && "bg-primary",
                        state === "transcribing" && "bg-secondary animate-pulse",
                        state === "thinking" && "bg-secondary animate-pulse",
                        state === "ai-speaking" && "bg-secondary",
                        state === "error" && "bg-destructive",
                        state === "idle" && "bg-muted-foreground"
                    )}
                />
                <span className="text-sm font-medium text-muted-foreground">
                    {label}
                </span>
            </div>

            {/* Show transcript when available */}
            {transcript && state === "user-speaking" && (
                <div className="rounded-lg bg-muted px-3 py-2 text-sm">
                    {transcript}
                </div>
            )}
        </div>
    );
}
