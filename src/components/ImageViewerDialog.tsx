import React, { useEffect, useState } from 'react';
import { Download, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { MediaEntry } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';

export const ImageViewerDialog: React.FC<{
  entry: MediaEntry;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const { resolvePlayableUri, exportMediaDownload } = useEncodal();
  const [src, setSrc] = useState<string>('');
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    resolvePlayableUri(entry).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [entry, resolvePlayableUri]);

  const toggleDoubleZoom = () => {
    if (scale > 1.1) {
      setScale(1);
      setOffset({ x: 0, y: 0 });
    } else {
      setScale(2.2);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col select-none">
      <div className="flex items-center justify-between px-4 py-3 bg-black/70 border-b border-white/10 text-white z-10">
        <div className="min-w-0 pr-3">
          <p className="text-sm font-semibold truncate">{entry.title}</p>
          {entry.width > 0 && (
            <p className="text-[11px] text-white/60 tabular-nums">
              {entry.width} × {entry.height}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setScale((s) => Math.max(0.5, Number((s - 0.35).toFixed(2))))}
            className="p-2 rounded-full hover:bg-white/10"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScale((s) => Math.min(5, Number((s + 0.35).toFixed(2))))}
            className="p-2 rounded-full hover:bg-white/10"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setRotation((r) => (r + 90) % 360)}
            className="p-2 rounded-full hover:bg-white/10"
            title="Rotate"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => exportMediaDownload(entry)}
            className="p-2 rounded-full hover:bg-white/10"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10" title="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="flex-1 flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
        onDoubleClick={toggleDoubleZoom}
        onWheel={(e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.2 : -0.2;
          setScale((s) => Math.min(5, Math.max(0.5, Number((s + delta).toFixed(2)))));
        }}
        onPointerDown={(e) => setDragging({ x: e.clientX - offset.x, y: e.clientY - offset.y })}
        onPointerMove={(e) => {
          if (!dragging) return;
          setOffset({ x: e.clientX - dragging.x, y: e.clientY - dragging.y });
        }}
        onPointerUp={() => setDragging(null)}
        onPointerCancel={() => setDragging(null)}
      >
        {src && (
          <img
            src={src}
            alt={entry.title}
            draggable={false}
            className="max-w-full max-h-full object-contain transition-transform duration-75"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
            }}
          />
        )}
      </div>
    </div>
  );
};
