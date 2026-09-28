"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface AudioVisualizerProps {
    isActive: boolean;
    audioLevel?: number; // 0 to 1
    className?: string;
}

export function AudioVisualizer({
    isActive,
    audioLevel = 0,
    className,
}: AudioVisualizerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const barCount = 20;
        const barWidth = 3;
        const gap = 2;
        const height = 40;

        canvas.width = barCount * (barWidth + gap);
        canvas.height = height;

        let animationId: number;

        function draw() {
            if (!ctx || !canvas) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const barHeights = Array.from({ length: barCount }, (_, i) => {
                if (!isActive) return 2;

                // Create wave effect based on position and audio level
                const phase = (Date.now() / 300 + i * 0.3) % (Math.PI * 2);
                const baseHeight = Math.sin(phase) * 0.3 + 0.3;
                return Math.max(2, baseHeight * audioLevel * height * 0.8);
            });

            // Get teal color from CSS variable
            const primaryColor = getComputedStyle(document.documentElement)
                .getPropertyValue("--primary")
                .trim();

            ctx.fillStyle = primaryColor || "#0d9488";

            barHeights.forEach((h, i) => {
                const x = i * (barWidth + gap);
                const y = (height - h) / 2;
                ctx.fillRect(x, y, barWidth, h);
            });

            animationId = requestAnimationFrame(draw);
        }

        draw();

        return () => {
            cancelAnimationFrame(animationId);
        };
    }, [isActive, audioLevel]);

    return (
        <div className={cn("flex items-center justify-center", className)}>
            <canvas
                ref={canvasRef}
                className="opacity-80"
                style={{ imageRendering: "crisp-edges" }}
            />
        </div>
    );
}
