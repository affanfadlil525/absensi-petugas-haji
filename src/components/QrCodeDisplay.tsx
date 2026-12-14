import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeDisplayProps {
  url: string;
  code: string;
  size?: number;
}

export const QrCodeDisplay: React.FC<QrCodeDisplayProps> = ({ url, code, size = 176 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(
      canvas,
      url,
      {
        width: size,
        margin: 2,
        color: {
          dark: '#3d2911',
          light: '#FFFFFF',
        },
      },
      (err) => {
        if (err) console.error('QR generation failed:', err);
      },
    );
  }, [url, size]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qr-absensi-${code}.png`;
    link.click();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="p-2 bg-white border border-stone-200 rounded-lg">
        <canvas ref={canvasRef} aria-label={`QR Code untuk link absensi ${code}`} />
      </div>
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Unduh QR PNG</span>
      </button>
    </div>
  );
};
