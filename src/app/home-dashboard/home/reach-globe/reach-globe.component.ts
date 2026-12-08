import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';
import { LAND_DOTS } from './globe-land.data';

export interface ReachMarket {
  key: string;
  label: string;
  lat: number;
  lon: number;
}

/** India hub the export routes start from. */
const HUB = { lat: 22, lon: 79 };

/** Markets pinned on the globe; the Global Reach chips focus these by key. */
export const REACH_MARKETS: ReachMarket[] = [
  { key: 'north-america', label: 'North America', lat: 40, lon: -98 },
  { key: 'europe', label: 'Europe', lat: 50, lon: 10 },
  { key: 'middle-east', label: 'Middle East', lat: 25, lon: 50 },
  { key: 'africa', label: 'Africa', lat: 2, lon: 22 },
  { key: 'asia', label: 'Asia', lat: 36, lon: 112 },
  { key: 'southeast-asia', label: 'Southeast Asia', lat: 4, lon: 106 }
];

type Vec = [number, number, number];

/**
 * Dotted 3D globe for the home page "Global Reach" section, drawn on a canvas with an
 * orthographic projection: no map library. It spins slowly, can be dragged, and
 * focusOn(key) turns it to a market. The draw loop runs outside Angular's zone and
 * only while the globe is on screen; with reduced motion it renders once per change.
 */
@Component({
  selector: 'app-reach-globe',
  standalone: true,
  templateUrl: './reach-globe.component.html',
  styleUrls: ['./reach-globe.component.scss']
})
export class ReachGlobeComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvasRef!: ElementRef<HTMLCanvasElement>;

  private ctx!: CanvasRenderingContext2D;
  private land: Vec[] = [];
  private routes: Vec[][] = [];
  private size = 0;
  private dpr = 1;

  // View: rotation (degrees) the globe is turned to, and where it is easing to.
  private rotLon = -70;
  private rotLat = 18;
  private targetLon: number | null = null;
  private targetLat: number | null = null;

  private dragging = false;
  private lastX = 0;
  private lastY = 0;
  private idleUntil = 0;
  private raf = 0;
  private visible = false;
  private reducedMotion = false;
  private startedAt = performance.now();
  private observer?: IntersectionObserver;
  private resizeObs?: ResizeObserver;

  activeKey: string | null = null;

  constructor(private zone: NgZone) {}

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) { return; }
    this.ctx = ctx;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    for (let i = 0; i + 3 < LAND_DOTS.length; i += 4) {
      const lat = parseInt(LAND_DOTS.substr(i, 2), 36) - 90;
      const lon = parseInt(LAND_DOTS.substr(i + 2, 2), 36) - 180;
      this.land.push(toVec(lat, lon));
    }
    this.routes = REACH_MARKETS.map(m => arcPoints(HUB, m, 48));

    this.zone.runOutsideAngular(() => {
      this.resizeObs = new ResizeObserver(() => this.resize());
      this.resizeObs.observe(canvas);
      this.resize();

      this.observer = new IntersectionObserver(entries => {
        this.visible = entries.some(e => e.isIntersecting);
        if (this.visible) { this.loop(); }
      });
      this.observer.observe(canvas);

      canvas.addEventListener('pointerdown', this.onDown);
      window.addEventListener('pointermove', this.onMove);
      window.addEventListener('pointerup', this.onUp);
      window.addEventListener('pointercancel', this.onUp);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
    this.resizeObs?.disconnect();
    const canvas = this.canvasRef?.nativeElement;
    canvas?.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.onUp);
  }

  /** Turn the globe so the market faces the viewer. */
  focusOn(key: string): void {
    const m = REACH_MARKETS.find(x => x.key === key);
    if (!m) { return; }
    this.activeKey = key;
    this.targetLon = -m.lon;
    this.targetLat = Math.max(-35, Math.min(35, m.lat));
    this.idleUntil = performance.now() + 6000;
    this.zone.runOutsideAngular(() => this.loop());
  }

  private resize(): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.size = Math.max(1, Math.round(rect.width));
    canvas.width = this.size * this.dpr;
    canvas.height = this.size * this.dpr;
    this.draw(performance.now());
  }

  private loop = (): void => {
    cancelAnimationFrame(this.raf);
    if (!this.visible) { return; }
    const now = performance.now();
    let moving = false;

    if (this.targetLon !== null && this.targetLat !== null) {
      const dLon = wrap(this.targetLon - this.rotLon);
      const dLat = this.targetLat - this.rotLat;
      this.rotLon += dLon * 0.08;
      this.rotLat += dLat * 0.08;
      if (Math.abs(dLon) < 0.1 && Math.abs(dLat) < 0.1) { this.targetLon = this.targetLat = null; }
      moving = true;
    } else if (!this.dragging && !this.reducedMotion && now > this.idleUntil) {
      this.rotLon += 0.06;
      moving = true;
    }

    this.draw(now);
    // Reduced motion: no idle spin or travelling dots, so stop once settled.
    if (moving || this.dragging || !this.reducedMotion) {
      this.raf = requestAnimationFrame(this.loop);
    }
  };

  private onDown = (e: PointerEvent): void => {
    this.dragging = true;
    this.targetLon = this.targetLat = null;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.canvasRef.nativeElement.setPointerCapture?.(e.pointerId);
    this.loop();
  };

  private onMove = (e: PointerEvent): void => {
    if (!this.dragging) { return; }
    const k = 180 / (this.size || 1);
    this.rotLon += (e.clientX - this.lastX) * k;
    this.rotLat = Math.max(-60, Math.min(60, this.rotLat + (e.clientY - this.lastY) * k));
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  };

  private onUp = (): void => {
    if (!this.dragging) { return; }
    this.dragging = false;
    this.idleUntil = performance.now() + 2500;
  };

  /** Rotate a unit vector into view space: x right, y up, z towards the viewer. */
  private project(v: Vec): Vec {
    const lo = rad(this.rotLon), la = rad(this.rotLat);
    // Spin about the polar axis.
    const x1 = v[0] * Math.cos(lo) + v[2] * Math.sin(lo);
    const z1 = -v[0] * Math.sin(lo) + v[2] * Math.cos(lo);
    // Tilt about the horizontal axis.
    const y2 = v[1] * Math.cos(la) - z1 * Math.sin(la);
    const z2 = v[1] * Math.sin(la) + z1 * Math.cos(la);
    return [x1, y2, z2];
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.size) { return; }
    const s = this.size;
    const r = s * 0.4;
    const cx = s / 2, cy = s / 2;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, s, s);

    // Atmosphere glow.
    const glow = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.22);
    glow.addColorStop(0, 'rgba(226, 191, 109, 0.28)');
    glow.addColorStop(1, 'rgba(226, 191, 109, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.22, 0, Math.PI * 2); ctx.fill();

    // Ocean sphere, lit from the upper left.
    const sea = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r);
    sea.addColorStop(0, '#2f6b48');
    sea.addColorStop(0.6, '#1a3c2a');
    sea.addColorStop(1, '#0d2117');
    ctx.fillStyle = sea;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

    // Land dots: bigger and brighter towards the viewer.
    for (const v of this.land) {
      const p = this.project(v);
      if (p[2] <= 0.02) { continue; }
      const a = 0.35 + p[2] * 0.65;
      ctx.fillStyle = `rgba(178, 226, 160, ${a.toFixed(3)})`;
      const d = (0.9 + p[2] * 1.0) * (s / 520);
      ctx.fillRect(cx + p[0] * r - d, cy - p[1] * r - d, d * 2, d * 2);
    }

    // Rim light.
    ctx.strokeStyle = 'rgba(226, 191, 109, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

    const t = this.reducedMotion ? 0.6 : ((now - this.startedAt) / 2600) % 1;
    // Lifted arc points just past the limb still show; ones far behind it do not.
    const visibleAt = (p: Vec) => p[2] > 0 || (p[2] > -0.2 && p[0] * p[0] + p[1] * p[1] > 1);

    // Routes from India: dashed gold arcs with a travelling spark.
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.4;
    this.routes.forEach((pts, i) => {
      const active = REACH_MARKETS[i].key === this.activeKey;
      ctx.strokeStyle = active ? 'rgba(255, 214, 120, 0.95)' : 'rgba(226, 191, 109, 0.7)';
      ctx.beginPath();
      let pen = false;
      for (const v of pts) {
        const p = this.project(v);
        if (!visibleAt(p)) { pen = false; continue; }
        const x = cx + p[0] * r, y = cy - p[1] * r;
        if (pen) { ctx.lineTo(x, y); } else { ctx.moveTo(x, y); pen = true; }
      }
      ctx.stroke();

      const sp = this.project(pts[Math.floor(((t + i * 0.17) % 1) * (pts.length - 1))]);
      if (visibleAt(sp)) {
        ctx.fillStyle = '#ffe3a1';
        ctx.beginPath(); ctx.arc(cx + sp[0] * r, cy - sp[1] * r, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.setLineDash([]);

    // India hub with a pulse.
    const hub = this.project(toVec(HUB.lat, HUB.lon));
    if (hub[2] > 0) {
      const hx = cx + hub[0] * r, hy = cy - hub[1] * r;
      const pulse = this.reducedMotion ? 0.5 : ((now - this.startedAt) / 1800) % 1;
      ctx.strokeStyle = `rgba(226, 191, 109, ${(1 - pulse).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hx, hy, 6 + pulse * 16, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e2bf6d';
      ctx.beginPath(); ctx.arc(hx, hy, 5.5, 0, Math.PI * 2); ctx.fill();
      this.label(hx, hy, 'India', true);
    }

    // Market pins and labels.
    REACH_MARKETS.forEach(m => {
      const p = this.project(toVec(m.lat, m.lon));
      if (p[2] <= 0.08) { return; }
      const x = cx + p[0] * r, y = cy - p[1] * r;
      const active = m.key === this.activeKey;
      ctx.fillStyle = active ? '#ffd678' : '#f2d58f';
      ctx.beginPath(); ctx.arc(x, y, active ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = Math.min(1, p[2] * 2.5);
      this.label(x, y, m.label, active);
      ctx.globalAlpha = 1;
    });
  }

  /** Small dark pill with a gold pin dot, as in the design. */
  private label(x: number, y: number, text: string, strong: boolean): void {
    const ctx = this.ctx;
    const fs = Math.max(10, Math.min(12.5, this.size / 42));
    ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
    const w = ctx.measureText(text).width + fs * 2;
    const h = fs * 1.9;
    // Sit to the right of the pin unless that would run off the canvas.
    const lx = x + 8 + w > this.size - 2 ? Math.max(2, x - 8 - w) : x + 8;
    const ly = Math.max(2, y - h - 6);
    ctx.fillStyle = strong ? 'rgba(18, 41, 29, 0.95)' : 'rgba(18, 41, 29, 0.82)';
    ctx.strokeStyle = strong ? 'rgba(255, 214, 120, 0.9)' : 'rgba(226, 191, 109, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, w, h, h / 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2bf6d';
    ctx.beginPath(); ctx.arc(lx + fs * 0.75, ly + h / 2, fs * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, lx + fs * 1.25, ly + h / 2 + 0.5);
  }
}

function rad(d: number): number { return d * Math.PI / 180; }

function wrap(d: number): number { return ((d + 540) % 360) - 180; }

function toVec(lat: number, lon: number): Vec {
  const la = rad(lat), lo = rad(lon);
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

/** Great-circle points from a to b, lifted off the surface in the middle. */
function arcPoints(a: { lat: number; lon: number }, b: { lat: number; lon: number }, n: number): Vec[] {
  const p = toVec(a.lat, a.lon), q = toVec(b.lat, b.lon);
  const dot = Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]));
  const omega = Math.acos(dot);
  const out: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s1 = Math.sin(t * omega) / Math.sin(omega);
    const lift = 1 + Math.sin(Math.PI * t) * Math.min(0.2, omega * 0.15);
    out.push([(s0 * p[0] + s1 * q[0]) * lift, (s0 * p[1] + s1 * q[1]) * lift, (s0 * p[2] + s1 * q[2]) * lift]);
  }
  return out;
}
