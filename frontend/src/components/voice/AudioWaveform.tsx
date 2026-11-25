import React, { useEffect, useRef } from 'react';
import { VoiceState } from '../../types';

interface AudioWaveformProps {
  state: VoiceState;
  color?: string;
}

export const AudioWaveform: React.FC<AudioWaveformProps> = ({ state, color = '#10B981' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      // Determine wave parameters based on state
      let numBars = 32;
      let barWidth = width / numBars - 2;
      let amplitude = 4;
      let speed = 0.05;

      if (state === 'LISTENING') {
        amplitude = 22;
        speed = 0.12;
      } else if (state === 'TRANSCRIBING') {
        amplitude = 18;
        speed = 0.15;
      } else if (state === 'SPEAKING') {
        amplitude = 28;
        speed = 0.16;
      } else if (state === 'THINKING' || state === 'EXECUTING_TOOLS' || state === 'PROCESSING') {
        amplitude = 14;
        speed = 0.22;
      } else if (state === 'INTERRUPTED') {
        amplitude = 6;
        speed = 0.08;
      }

      ctx.fillStyle = 
        state === 'SPEAKING' ? '#06B6D4' :
        state === 'LISTENING' || state === 'TRANSCRIBING' ? '#10B981' :
        state === 'THINKING' || state === 'EXECUTING_TOOLS' || state === 'PROCESSING' ? '#A855F7' :
        state === 'INTERRUPTED' ? '#F59E0B' :
        state === 'ERROR' ? '#EF4444' : '#64748B';

      for (let i = 0; i < numBars; i++) {
        const x = i * (barWidth + 2);
        // Sine wave modulation with harmonic perturbation
        const wave = Math.sin(phase + i * 0.35) * Math.cos(phase * 0.7 + i * 0.2);
        const barHeight = Math.max(4, Math.abs(wave) * amplitude + 3);
        const y = centerY - barHeight / 2;

        // Draw rounded bar
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();
      }

      phase += speed;
      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [state, color]);

  return (
    <div className="flex items-center justify-center w-full py-2">
      <canvas
        ref={canvasRef}
        width={320}
        height={64}
        className="w-full max-w-[320px] h-16 drop-shadow-[0_0_12px_rgba(16,185,129,0.25)]"
      />
    </div>
  );
};
