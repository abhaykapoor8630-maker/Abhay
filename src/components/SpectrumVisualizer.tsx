import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/playerEngine';

interface SpectrumVisualizerProps {
  isPlaying: boolean;
  barCount?: number;
  className?: string;
}

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  isPlaying,
  barCount = 26,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const freqData = new Uint8Array(32);
    let phase = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth || 240;
      const height = canvas.clientHeight || 40;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const hasRealData = isPlaying && audioEngine.getAnalyserData(freqData);
      phase += isPlaying ? 0.085 : 0.02;

      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      const grad = ctx.createLinearGradient(0, height, 0, 0);
      grad.addColorStop(0, 'rgba(163,163,163,0.45)');
      grad.addColorStop(1, 'rgba(255,255,255,0.95)');
      ctx.fillStyle = grad;

      for (let i = 0; i < barCount; i++) {
        let ratio = 0.14;
        if (prefersReduced) {
          ratio = isPlaying ? 0.35 + (i % 3) * 0.12 : 0.14;
        } else if (hasRealData) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / barCount) * 20));
          const realVal = freqData[bin] / 255;
          const fallbackWave = (Math.sin(phase + i * 0.45) * 0.5 + 0.5) * 0.42;
          ratio = Math.max(0.12, Math.min(1, realVal > 0.04 ? realVal * 1.15 : fallbackWave));
        } else if (isPlaying) {
          ratio = 0.2 + (Math.sin(phase + i * 0.55) * 0.5 + 0.5) * 0.62;
        } else {
          ratio = 0.12 + (Math.sin(i * 0.7) * 0.5 + 0.5) * 0.12;
        }

        const barH = Math.max(3, ratio * height);
        const x = i * (barWidth + gap);
        const y = height - barH;
        const r = Math.min(barWidth / 2, 2);

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, r);
        ctx.fill();
      }

      ctx.restore();
      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, barCount]);

  return <canvas ref={canvasRef} className={`block w-full ${className}`} aria-hidden="true" />;
};
