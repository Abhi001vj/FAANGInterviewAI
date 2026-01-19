import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { Shape, ShapeType } from '../types';

interface WhiteboardProps {
  onCapture: (dataUrl: string) => void;
}

export interface WhiteboardHandle {
  getSnapshot: () => string;
}

const Whiteboard = forwardRef<WhiteboardHandle, WhiteboardProps>((props, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [currentTool, setCurrentTool] = useState<ShapeType>('rect');
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [tempShape, setTempShape] = useState<Shape | null>(null);

  useImperativeHandle(ref, () => ({
    getSnapshot: () => {
      if (canvasRef.current) {
        return canvasRef.current.toDataURL('image/png');
      }
      return '';
    }
  }));

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.offsetWidth;
        canvasRef.current.height = containerRef.current.offsetHeight;
        drawAll();
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Redraw when shapes change
  useEffect(() => {
    drawAll();
  }, [shapes, tempShape]); // eslint-disable-line react-hooks/exhaustive-deps

  const drawAll = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#1e293b'; // Slate 800
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid lines
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
    }
    for (let y = 0; y < canvas.height; y += 40) {
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();

    // Draw Shapes
    [...shapes, ...(tempShape ? [tempShape] : [])].forEach(shape => {
      drawShape(ctx, shape);
    });
  };

  const drawShape = (ctx: CanvasRenderingContext2D, shape: Shape) => {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#0f172a';

    if (shape.type === 'rect') {
      ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
      ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
      drawLabel(ctx, "Service", shape.x + shape.width / 2, shape.y + shape.height / 2);
    } else if (shape.type === 'database') {
      // Cylinder approximation
      const ellipseHeight = shape.height * 0.2;
      ctx.beginPath();
      ctx.ellipse(shape.x + shape.width / 2, shape.y + ellipseHeight / 2, shape.width / 2, ellipseHeight / 2, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(shape.x, shape.y + ellipseHeight / 2);
      ctx.lineTo(shape.x, shape.y + shape.height - ellipseHeight / 2);
      ctx.ellipse(shape.x + shape.width / 2, shape.y + shape.height - ellipseHeight / 2, shape.width / 2, ellipseHeight / 2, 0, 0, Math.PI);
      ctx.lineTo(shape.x + shape.width, shape.y + ellipseHeight / 2);
      ctx.fill();
      ctx.stroke();
      
      // Bottom full ellipse
      ctx.beginPath();
      ctx.ellipse(shape.x + shape.width / 2, shape.y + shape.height - ellipseHeight / 2, shape.width / 2, ellipseHeight / 2, 0, 0, 2 * Math.PI);
      // We don't fill/stroke the whole bottom to keep the cylinder look, just the visible curve
      ctx.stroke();

      drawLabel(ctx, "DB", shape.x + shape.width / 2, shape.y + shape.height / 2);

    } else if (shape.type === 'actor') {
       // Simple stick figure head
       ctx.beginPath();
       ctx.arc(shape.x + shape.width/2, shape.y + shape.height/3, shape.width/3, 0, 2 * Math.PI);
       ctx.stroke();
       // Body
       ctx.beginPath();
       ctx.moveTo(shape.x + shape.width/2, shape.y + shape.height/3 + shape.width/3);
       ctx.lineTo(shape.x + shape.width/2, shape.y + shape.height);
       ctx.stroke();
       drawLabel(ctx, "User", shape.x + shape.width/2, shape.y + shape.height + 15);
    } else if (shape.type === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(shape.x, shape.y);
      ctx.lineTo(shape.x + shape.width, shape.y + shape.height);
      ctx.stroke();
      // Arrowhead (simple)
      ctx.beginPath();
      ctx.arc(shape.x + shape.width, shape.y + shape.height, 4, 0, 2 * Math.PI);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
    }
  };

  const drawLabel = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number) => {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setStartPos({ x, y });
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const width = currentX - startPos.x;
    const height = currentY - startPos.y;

    setTempShape({
      id: 'temp',
      type: currentTool,
      x: startPos.x,
      y: startPos.y,
      width,
      height
    });
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (tempShape) {
      setShapes([...shapes, { ...tempShape, id: Date.now().toString() }]);
      setTempShape(null);
    }
  };

  return (
    <div className="flex flex-col h-full w-full relative">
      <div className="absolute top-4 left-4 flex space-x-2 bg-slate-900/80 p-2 rounded-lg border border-slate-700 z-10 backdrop-blur-sm">
        <ToolButton active={currentTool === 'rect'} onClick={() => setCurrentTool('rect')} icon="⬜" label="Service" />
        <ToolButton active={currentTool === 'database'} onClick={() => setCurrentTool('database')} icon="🛢️" label="Database" />
        <ToolButton active={currentTool === 'actor'} onClick={() => setCurrentTool('actor')} icon="👤" label="User" />
        <ToolButton active={currentTool === 'arrow'} onClick={() => setCurrentTool('arrow')} icon="↘️" label="Connect" />
        <button 
          onClick={() => setShapes([])}
          className="p-2 rounded hover:bg-red-900/50 text-red-400 transition-colors"
          title="Clear"
        >
          🗑️
        </button>
      </div>
      <div ref={containerRef} className="flex-1 overflow-hidden bg-slate-900 cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
      </div>
    </div>
  );
});

const ToolButton = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: string, label: string }) => (
  <button
    onClick={onClick}
    className={`p-2 rounded flex flex-col items-center justify-center w-12 h-12 transition-all ${
      active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
    }`}
    title={label}
  >
    <span className="text-lg">{icon}</span>
  </button>
);

export default Whiteboard;