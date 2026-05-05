import { useEffect, useRef } from 'react';

export default function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Use willReadFrequently=false + alpha for GPU compositing
    const ctx = canvas.getContext('2d', { alpha: true, willReadFrequently: false });
    if (!ctx) return;

    const fontSize = 14; // larger = fewer columns = less work
    let animId: number;
    let drops: number[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const cols = Math.floor(canvas.width / fontSize);
      // preserve existing drops, fill new ones
      drops = Array.from({ length: cols }, (_, i) => drops[i] ?? Math.random() * -50);
    };

    resize();

    // Debounced resize
    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 200);
    };
    window.addEventListener('resize', onResize);

    const chars = '01アカサタナ!@#$%<>?/\\{}';
    const charArr = chars.split('');
    const len = charArr.length;

    // Pre-set font once
    ctx.font = `${fontSize}px "Share Tech Mono", monospace`;

    let lastTime = 0;
    const FPS = 20; // 20fps is plenty for background rain
    const INTERVAL = 1000 / FPS;

    const draw = (now: number) => {
      animId = requestAnimationFrame(draw);
      if (now - lastTime < INTERVAL) return;
      lastTime = now;

      ctx.fillStyle = 'rgba(10,10,15,0.08)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = 'rgba(0,255,65,0.18)';
      ctx.font = `${fontSize}px "Share Tech Mono", monospace`;

      const cols = drops.length;
      for (let i = 0; i < cols; i++) {
        const char = charArr[Math.floor(Math.random() * len)];
        ctx.fillText(char, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.97) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 opacity-25"
      style={{ willChange: 'contents' }}
    />
  );
}
