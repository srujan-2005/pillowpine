import { useId, type ReactNode } from "react";
import type { DerivedConfig } from "@/lib/config";

// Line drawings in real centimetres, mapped into a fixed viewBox. The scale comes from the
// product's largest selection, so a smaller one is drawn smaller.

const VB_W = 340;
const MAX_DRAW_H = 210;
const PAD = { l: 48, r: 48, t: 32, b: 40 };
const INK = "var(--color-ink)";

interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

function makeFrame(b: Bounds) {
  const availW = VB_W - PAD.l - PAD.r;
  const k = Math.min(availW / (b.x1 - b.x0), MAX_DRAW_H / (b.y1 - b.y0));
  const offX = PAD.l + (availW - (b.x1 - b.x0) * k) / 2;
  // The viewBox is only as tall as the drawing needs.
  const height = PAD.t + (b.y1 - b.y0) * k + PAD.b;
  const baseY = height - PAD.b;
  return {
    k,
    height,
    X: (x: number) => offX + (x - b.x0) * k,
    Y: (y: number) => baseY - (y - b.y0) * k,
  };
}
type Frame = ReturnType<typeof makeFrame>;

const LINE = {
  stroke: INK,
  strokeWidth: 1.5,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const DASH = "5 4";

interface BoxProps {
  f: Frame;
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  fill?: string;
  dashed?: boolean;
}
function Box({ f, x, y, w, h, r = 0, fill = "none", dashed = false }: BoxProps) {
  return (
    <rect
      x={f.X(x)}
      y={f.Y(y + h)}
      width={w * f.k}
      height={h * f.k}
      rx={r * f.k}
      fill={fill}
      strokeDasharray={dashed ? DASH : undefined}
      {...LINE}
    />
  );
}

type Pt = [number, number];
function Poly({
  f,
  pts,
  closed = true,
  dashed = false,
  fill = "none",
}: {
  f: Frame;
  pts: Pt[];
  closed?: boolean;
  dashed?: boolean;
  fill?: string;
}) {
  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${f.X(x)} ${f.Y(y)}`).join(" ");
  return (
    <path
      d={closed ? `${d} Z` : d}
      fill={fill}
      strokeDasharray={dashed ? DASH : undefined}
      {...LINE}
    />
  );
}

function Dot({ f, x, y, r, dashed = false }: { f: Frame; x: number; y: number; r: number; dashed?: boolean }) {
  return (
    <circle
      cx={f.X(x)}
      cy={f.Y(y)}
      r={r * f.k}
      fill="none"
      strokeDasharray={dashed ? DASH : undefined}
      {...LINE}
    />
  );
}

function Label({ x, y, children, rotate }: { x: number; y: number; children: ReactNode; rotate?: boolean }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={12}
      fontFamily="var(--font-sans)"
      fill={INK}
      textAnchor="middle"
      transform={rotate ? `rotate(-90 ${x} ${y})` : undefined}
    >
      {children}
    </text>
  );
}

const THIN = { stroke: INK, strokeWidth: 1, fill: "none", strokeLinecap: "round" } as const;

function head(x: number, y: number, dx: number, dy: number) {
  // Open arrowhead at (x, y) pointing along (dx, dy).
  const s = 5;
  const px = -dy;
  const py = dx;
  return `M${x - dx * s + px * 3} ${y - dy * s + py * 3} L${x} ${y} L${x - dx * s - px * 3} ${y - dy * s - py * 3}`;
}

/** Horizontal dimension from a to b (cm), drawn `off` pixels below (+) or above (−) height y. */
function HDim({ f, a, b, y, off, label }: { f: Frame; a: number; b: number; y: number; off: number; label: string }) {
  const xa = f.X(a);
  const xb = f.X(b);
  const base = f.Y(y);
  const py = base + off;
  const gap = off > 0 ? 4 : -4;
  return (
    <g>
      <path d={`M${xa} ${base + gap} V${py + gap} M${xb} ${base + gap} V${py + gap}`} {...THIN} />
      <path d={`M${xa} ${py} H${xb} ${head(xa, py, -1, 0)} ${head(xb, py, 1, 0)}`} {...THIN} />
      <Label x={(xa + xb) / 2} y={off > 0 ? py + 15 : py - 6}>
        {label}
      </Label>
    </g>
  );
}

/** Vertical dimension from a to b (cm), drawn `off` pixels right (+) or left (−) of x. */
function VDim({ f, a, b, x, off, label }: { f: Frame; a: number; b: number; x: number; off: number; label: string }) {
  const ya = f.Y(a);
  const yb = f.Y(b);
  const base = f.X(x);
  const px = base + off;
  const gap = off > 0 ? 4 : -4;
  return (
    <g>
      <path d={`M${base + gap} ${ya} H${px + gap} M${base + gap} ${yb} H${px + gap}`} {...THIN} />
      <path d={`M${px} ${ya} V${yb} ${head(px, ya, 0, 1)} ${head(px, yb, 0, -1)}`} {...THIN} />
      <Label x={off > 0 ? px + 15 : px - 7} y={(ya + yb) / 2} rotate>
        {label}
      </Label>
    </g>
  );
}

/** Text on a tile-coloured plate so it stays readable over hatching. */
function Plate({ f, x, y, children, width }: { f: Frame; x: number; y: number; children: string; width: number }) {
  const cx = f.X(x);
  const cy = f.Y(y);
  return (
    <g>
      <rect x={cx - width / 2} y={cy - 9} width={width} height={18} fill="var(--color-tile)" />
      <Label x={cx} y={cy + 4}>
        {children}
      </Label>
    </g>
  );
}

interface View {
  title: string;
  bounds: Bounds;
  draw: (f: Frame, hatch: string) => ReactNode;
}

function sofaFront(w: number, h: number, maxW: number, maxH: number): View {
  return {
    title: "Front",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: maxH },
    draw: (f) => {
      const inner = w - 28;
      return (
        <>
          <Box f={f} x={6} y={0} w={5} h={12} />
          <Box f={f} x={w - 11} y={0} w={5} h={12} />
          <Box f={f} x={14} y={12} w={inner} h={16} />
          {[0, 1, 2].map((i) => (
            <Box key={`s${i}`} f={f} x={14 + (inner / 3) * i} y={28} w={inner / 3} h={16} r={2} />
          ))}
          {[0, 1, 2].map((i) => (
            <Box key={`b${i}`} f={f} x={14 + (inner / 3) * i} y={44} w={inner / 3} h={h - 44} r={3} />
          ))}
          <Box f={f} x={0} y={12} w={14} h={46} r={2} />
          <Box f={f} x={w - 14} y={12} w={14} h={46} r={2} />
          <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
          <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
        </>
      );
    },
  };
}

function sofaTop(w: number, d: number, maxW: number, maxD: number): View {
  return {
    title: "Top",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: maxD },
    draw: (f) => {
      const inner = w - 28;
      return (
        <>
          <Box f={f} x={0} y={0} w={w} h={d} r={2} />
          <Box f={f} x={14} y={d - 22} w={inner} h={22} />
          {[0, 1, 2].map((i) => (
            <Box key={i} f={f} x={14 + (inner / 3) * i} y={2} w={inner / 3} h={d - 24} r={2} />
          ))}
          <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
          <VDim f={f} a={0} b={d} x={0} off={-16} label={`D${d}`} />
        </>
      );
    },
  };
}

function lShapeTop(w: number, d: number, mirror: boolean, maxW: number, maxD: number): View {
  return {
    title: "Top",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: maxD },
    draw: (f) => {
      const md = 95; // depth of the main run
      const cw = Math.round(w * 0.36); // chaise width
      const m = (x: number) => (mirror ? w - x : x);
      const mid = 14 + (w - cw - 14) / 2;
      return (
        <>
          <Poly
            f={f}
            pts={[
              [m(0), d],
              [m(w), d],
              [m(w), 0],
              [m(w - cw), 0],
              [m(w - cw), d - md],
              [m(0), d - md],
            ]}
          />
          <Poly f={f} closed={false} pts={[[m(14), d - 22], [m(w), d - 22]]} />
          <Poly f={f} closed={false} pts={[[m(14), d - md], [m(14), d]]} />
          <Poly f={f} closed={false} pts={[[m(mid), d - md], [m(mid), d - 22]]} />
          <Poly f={f} closed={false} pts={[[m(w - cw), d - md], [m(w - cw), d - 22]]} />
          <HDim f={f} a={0} b={w} y={d} off={-16} label={`W${w}`} />
          <VDim f={f} a={0} b={d} x={mirror ? 0 : w} off={mirror ? -16 : 16} label={`D${d}`} />
        </>
      );
    },
  };
}

function bedFront(w: number, h: number, storage: boolean, maxW: number): View {
  return {
    title: "Front",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: h },
    draw: (f, hatch) => (
      <>
        <Box f={f} x={0} y={30} w={w} h={h - 30} r={2} />
        <Box f={f} x={8} y={30} w={w - 16} h={22} r={3} fill="var(--color-tile)" />
        {storage ? (
          <Box f={f} x={0} y={3} w={w} h={27} fill={hatch} />
        ) : (
          <>
            <Box f={f} x={0} y={14} w={w} h={16} />
            <Box f={f} x={4} y={0} w={6} h={14} />
            <Box f={f} x={w - 10} y={0} w={6} h={14} />
          </>
        )}
        <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
        <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
      </>
    ),
  };
}

function bedSide(l: number, h: number, storage: boolean): View {
  return {
    title: "Side",
    bounds: { x0: 0, x1: l, y0: 0, y1: h },
    draw: (f, hatch) => (
      <>
        <Box f={f} x={0} y={storage ? 3 : 14} w={8} h={h - (storage ? 3 : 14)} r={1} />
        <Box f={f} x={10} y={30} w={l - 14} h={22} r={3} />
        {storage ? (
          <>
            <Box f={f} x={8} y={3} w={l - 8} h={27} fill={hatch} />
            <Plate f={f} x={8 + (l - 8) / 2} y={16.5} width={104}>
              Storage 1,200 L
            </Plate>
          </>
        ) : (
          <>
            <Box f={f} x={8} y={14} w={l - 8} h={16} />
            <Box f={f} x={2} y={0} w={5} h={14} />
            <Box f={f} x={l - 9} y={0} w={5} h={14} />
          </>
        )}
        <HDim f={f} a={0} b={l} y={0} off={18} label={`L${l}`} />
        <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
      </>
    ),
  };
}

function deskFront(w: number, h: number, maxW: number): View {
  return {
    title: "Front",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: h },
    draw: (f, hatch) => (
      <>
        <Box f={f} x={0} y={h - 4} w={w} h={4} />
        <Box f={f} x={7} y={h - 8} w={w - 14} h={4} />
        <Box f={f} x={3} y={0} w={4} h={h - 4} />
        <Box f={f} x={w - 7} y={0} w={4} h={h - 4} />
        <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
        <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
      </>
    ),
  };
}

function deskTop(w: number, d: number, maxW: number): View {
  return {
    title: "Top",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: d },
    draw: (f, hatch) => (
      <>
        <Box f={f} x={0} y={0} w={w} h={d} />
        {[
          [3, 3],
          [w - 7, 3],
          [3, d - 7],
          [w - 7, d - 7],
        ].map(([x, y], i) => (
          <Box key={i} f={f} x={x ?? 0} y={y ?? 0} w={4} h={4} dashed />
        ))}
        <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
        <VDim f={f} a={0} b={d} x={0} off={-16} label={`D${d}`} />
      </>
    ),
  };
}

function coffeeFront(w: number, h: number, maxW: number): View {
  return {
    title: "Front",
    // Extra headroom so the low table is not drawn oversized.
    bounds: { x0: 0, x1: maxW, y0: 0, y1: h + 20 },
    draw: (f, hatch) => (
      <>
        <Box f={f} x={0} y={h - 5} w={w} h={5} r={2} />
        <Box f={f} x={6} y={0} w={7} h={h - 5} r={3} />
        <Box f={f} x={w - 13} y={0} w={7} h={h - 5} r={3} />
        <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
        <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
      </>
    ),
  };
}

function coffeeTop(w: number, d: number, round: boolean, maxW: number, maxD: number): View {
  return {
    title: "Top",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: maxD },
    draw: (f) =>
      round ? (
        <>
          <Dot f={f} x={w / 2} y={d / 2} r={w / 2} />
          {[
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ].map(([sx, sy], i) => (
            <Dot key={i} f={f} x={w / 2 + (sx ?? 0) * 23} y={d / 2 + (sy ?? 0) * 23} r={3.5} dashed />
          ))}
          <HDim f={f} a={0} b={w} y={0} off={18} label={`Ø${w}`} />
        </>
      ) : (
        <>
          <Box f={f} x={0} y={0} w={w} h={d} r={7} />
          {[
            [9.5, 9.5],
            [w - 9.5, 9.5],
            [9.5, d - 9.5],
            [w - 9.5, d - 9.5],
          ].map(([x, y], i) => (
            <Dot key={i} f={f} x={x ?? 0} y={y ?? 0} r={3.5} dashed />
          ))}
          <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
          <VDim f={f} a={0} b={d} x={0} off={-16} label={`D${d}`} />
        </>
      ),
  };
}

function officeChairFront(w: number, seat: [number, number], h: number, headrest: boolean, maxH: number): View {
  return {
    title: "Front",
    bounds: { x0: 0, x1: w, y0: 0, y1: maxH },
    draw: (f) => {
      const s = seat[1];
      // The backrest always ends at the same height; the headrest sits above it.
      const back = headrest ? h - 20 : h;
      return (
        <>
          <Poly f={f} closed={false} pts={[[3, 6], [33, 12], [63, 6]]} />
          <Dot f={f} x={3} y={3} r={3} />
          <Dot f={f} x={33} y={3} r={3} />
          <Dot f={f} x={63} y={3} r={3} />
          <Box f={f} x={31} y={12} w={4} h={s - 18} />
          <Box f={f} x={8} y={s - 6} w={50} h={6} r={2} />
          <Poly f={f} closed={false} pts={[[33, s], [33, s + 8]]} />
          <Box f={f} x={11} y={s + 8} w={44} h={back - s - 8} r={4} />
          <Box f={f} x={3} y={s - 4} w={3} h={22} />
          <Box f={f} x={0} y={s + 18} w={10} h={3} r={1} />
          <Box f={f} x={60} y={s - 4} w={3} h={22} />
          <Box f={f} x={56} y={s + 18} w={10} h={3} r={1} />
          {headrest ? (
            <>
              <Box f={f} x={31} y={back} w={4} h={6} />
              <Box f={f} x={19} y={back + 6} w={28} h={14} r={4} />
            </>
          ) : null}
          <VDim f={f} a={0} b={h} x={w} off={16} label={`H${h}`} />
          <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
          <VDim f={f} a={0} b={s} x={0} off={-16} label={`Seat ${seat[0]}–${seat[1]}`} />
        </>
      );
    },
  };
}

function officeChairTop(w: number, d: number): View {
  return {
    title: "Top",
    bounds: { x0: 0, x1: w, y0: 0, y1: d },
    draw: (f) => (
      <>
        <Dot f={f} x={w / 2} y={30} r={29} dashed />
        <Box f={f} x={8} y={4} w={w - 16} h={48} r={7} fill="var(--color-tile)" />
        <Box f={f} x={11} y={54} w={w - 22} h={8} r={4} />
        <Box f={f} x={0} y={16} w={8} h={28} r={2} fill="var(--color-tile)" />
        <Box f={f} x={w - 8} y={16} w={8} h={28} r={2} fill="var(--color-tile)" />
        <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
        <VDim f={f} a={0} b={d} x={0} off={-16} label={`D${d}`} />
      </>
    ),
  };
}

function loungeFront(w: number, h: number, maxW: number): View {
  return {
    title: "Front",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: h },
    draw: (f) => (
      <>
        <Poly f={f} pts={[[3, 0], [6, 0], [9, 20], [5, 20]]} />
        <Poly f={f} pts={[[w - 3, 0], [w - 6, 0], [w - 9, 20], [w - 5, 20]]} />
        <Box f={f} x={4} y={20} w={w - 8} h={5} />
        <Box f={f} x={9} y={25} w={w - 18} h={14} r={3} />
        <Box f={f} x={11} y={39} w={w - 22} h={h - 39} r={3} />
        <Poly f={f} closed={false} pts={[[5.5, 25], [5.5, 44]]} />
        <Poly f={f} closed={false} pts={[[w - 5.5, 25], [w - 5.5, 44]]} />
        <Box f={f} x={0} y={44} w={10} h={4} r={1.5} />
        <Box f={f} x={w - 10} y={44} w={10} h={4} r={1.5} />
        <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
        <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
      </>
    ),
  };
}

function loungeTop(w: number, d: number, ottoman: boolean, maxW: number, maxD: number): View {
  const gap = 18;
  const ow = 55;
  const od = 45;
  return {
    title: "Top",
    // Room for the ottoman is always reserved so the chair does not jump when it is added.
    bounds: { x0: 0, x1: maxW, y0: -(gap + od), y1: maxD },
    draw: (f) => {
      const ox = (w - ow) / 2;
      return (
        <>
          <Box f={f} x={0} y={0} w={w} h={d} r={3} />
          <Box f={f} x={9} y={d - 20} w={w - 18} h={16} r={3} />
          <Box f={f} x={9} y={4} w={w - 18} h={d - 26} r={3} />
          <Box f={f} x={0} y={10} w={7} h={d - 22} r={2} />
          <Box f={f} x={w - 7} y={10} w={7} h={d - 22} r={2} />
          <HDim f={f} a={0} b={w} y={d} off={-16} label={`W${w}`} />
          <VDim f={f} a={0} b={d} x={0} off={-16} label={`D${d}`} />
          {ottoman ? (
            <>
              <Box f={f} x={ox} y={-(gap + od)} w={ow} h={od} r={3} />
              <Label x={f.X(w / 2)} y={f.Y(-(gap + od / 2)) + 4}>
                H42
              </Label>
              <HDim f={f} a={ox} b={ox + ow} y={-(gap + od)} off={18} label={`W${ow}`} />
              <VDim f={f} a={-(gap + od)} b={-gap} x={ox + ow} off={16} label={`D${od}`} />
            </>
          ) : null}
        </>
      );
    },
  };
}

function reclinerFront(w: number, h: number, seats: number, maxW: number, maxH: number): View {
  return {
    title: "Front",
    bounds: { x0: 0, x1: maxW, y0: 0, y1: maxH },
    draw: (f) => {
      const seatW = (w - 32) / seats;
      return (
        <>
          {Array.from({ length: seats }, (_, i) => (
            <g key={i}>
              <Box f={f} x={16 + seatW * i} y={44} w={seatW} h={h - 44} r={5} />
              <Box f={f} x={16 + seatW * i} y={30} w={seatW} h={14} r={2} />
              <Box f={f} x={16 + seatW * i} y={5} w={seatW} h={25} r={2} />
            </g>
          ))}
          <Box f={f} x={0} y={3} w={16} h={57} r={5} />
          <Box f={f} x={w - 16} y={3} w={16} h={57} r={5} />
          <HDim f={f} a={0} b={w} y={0} off={18} label={`W${w}`} />
          <VDim f={f} a={0} b={h} x={0} off={-16} label={`H${h}`} />
        </>
      );
    },
  };
}

function reclinerSide(d: number, h: number, maxH: number): View {
  const reclined = 160; // length when fully reclined
  const back = 25; // how far the reclined back reaches behind the chair
  return {
    title: "Side",
    bounds: { x0: -back, x1: 175 - back, y0: 0, y1: maxH },
    draw: (f) => (
      <>
        <Box f={f} x={4} y={3} w={d - 4} h={41} r={3} />
        <Poly f={f} pts={[[4, 44], [0, h], [18, h], [24, 44]]} />
        <Box f={f} x={12} y={44} w={d - 22} h={16} r={5} />
        <Poly f={f} dashed pts={[[8, 44], [-back, 72], [-back + 7, 84], [24, 54]]} />
        <Poly f={f} dashed pts={[[d, 38], [reclined - back, 38], [reclined - back, 46], [d, 46]]} />
        <HDim f={f} a={-back} b={reclined - back} y={h} off={-16} label={`Reclined ${reclined}`} />
        <HDim f={f} a={0} b={d} y={0} off={18} label={`D${d}`} />
        <VDim f={f} a={0} b={h} x={-back} off={-12} label={`H${h}`} />
      </>
    ),
  };
}

function viewsFor(config: DerivedConfig): View[] {
  const { product, dims, maxDims, flags } = config;
  const { w, d, h } = dims;
  const { w: maxW, d: maxD, h: maxH } = maxDims;
  switch (product.diagram) {
    case "sofa":
      return [sofaFront(w, h, maxW, maxH), sofaTop(w, d, maxW, maxD)];
    case "l-shape":
      return [sofaFront(w, h, maxW, maxH), lShapeTop(w, d, flags.chaiseLeft, maxW, maxD)];
    case "bed":
      return [bedFront(w, h, flags.storage, maxW), bedSide(d, h, flags.storage)];
    case "desk":
      return [deskFront(w, h, maxW), deskTop(w, d, maxW)];
    case "coffee":
      return [coffeeFront(w, h, maxW), coffeeTop(w, d, flags.round, maxW, maxD)];
    case "office-chair":
      return [
        officeChairFront(w, product.seat ?? [44, 52], h, flags.headrest, maxH),
        officeChairTop(w, d),
      ];
    case "lounge":
      return [loungeFront(w, h, maxW), loungeTop(w, d, flags.ottoman, maxW, maxD)];
    case "recliner":
      return [reclinerFront(w, h, flags.twoSeats ? 2 : 1, maxW, maxH), reclinerSide(d, h, maxH)];
  }
}

export function DimensionDiagram({ config }: { config: DerivedConfig }) {
  const hatchId = `hatch${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const views = viewsFor(config);
  return (
    <div className="rounded-box bg-tile p-6 max-md:p-4">
      <div className="text-label">Dimensions</div>
      <div className="mt-4 grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
        {views.map((view) => {
          const f = makeFrame(view.bounds);
          return (
            <figure key={view.title} className="m-0">
              <svg
                viewBox={`0 0 ${VB_W} ${f.height}`}
                className="block h-auto w-full"
                role="img"
                aria-label={`${config.product.name} ${view.title.toLowerCase()} view, dimensions in centimetres`}
              >
                <defs>
                  <pattern
                    id={hatchId}
                    width={6}
                    height={6}
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <line x1={0} y1={0} x2={0} y2={6} stroke="var(--color-muted)" strokeWidth={0.75} />
                  </pattern>
                </defs>
                {view.draw(f, `url(#${hatchId})`)}
              </svg>
              <figcaption className="text-label text-center text-muted">{view.title}</figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
