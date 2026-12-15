'use client';

import clsx from 'clsx';
import { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { createFrameLoop, motionReduced } from '../../../registry/glassyui/lib/liquid-motion';
import { mergeRefs } from './internal/merge-refs';
import { useInView } from './internal/use-in-view';
import './styles/phone.css';

/** The same finishes as GlassLaptopFinish. */
export type GlassPhoneFinish = 'black' | 'silver';

export type GlassPhoneCamera = 'punch-hole' | 'pill';

export type GlassPhoneTilt = { x: number; y: number; z?: number };

/** Like GlassLaptop, it fills its container's width; size it with className or style. */
export type GlassPhoneProps = HTMLAttributes<HTMLElement> & {
  /** The case colour. */
  finish?: GlassPhoneFinish;
  /** The width in CSS pixels the screen lays its content out at. Defaults to 402. */
  resolution?: number;
  camera?: GlassPhoneCamera;
  /** Time and system glyphs, or false to hide them. */
  statusBar?: { time?: string } | false;
  /** Fills the screen behind every screen, so glass on a screen bends it. */
  wallpaper?: ReactNode;
  /**
   * Screens to switch between. Without them, children fill the screen; with them, children
   * render above every screen, for parts that stay put such as a tab bar.
   */
  screens?: ReactNode[];
  activeScreen?: number;
  transition?: 'push' | 'none';
  /** A resting 3D rotation in degrees. Named tilt because GlassPhoneDuo's pose is a named posture such as 'tent'. */
  tilt?: GlassPhoneTilt;
  /** Leans toward a mouse pointer by up to this many degrees. Off for touch and reduced motion. */
  followPointer?: number | false;
  /** A faint reflection across the cover glass. Reduced transparency removes it. */
  glare?: boolean;
};

// The screen's layout in points. The body around it is drawn to a 6.3-inch model's proportions
// in phone.css, the same geometry as the home page keynote's phone.
const SCREEN_WIDTH = 402;

// Layers behind the front that show the body's thickness once it turns, each one step deeper.
const EDGE_STYLES = Array.from(
  { length: 6 },
  // SAFETY: CSSProperties has no custom-property index; this adds one number-valued property.
  (_, index) => ({ '--lg-phone-edge-index': index + 1 }) as CSSProperties,
);

// The share of the remaining distance the lean covers in one frame at 60 frames a second.
const LEAN_EASE = 0.085;

const PUSH_DURATION = 560;

// The back screen shifts a little under the one pushed over it, as a navigation stack does.
const BACK_SHIFT = '-28%';

type Pages = { phase: 'still'; active: number } | { phase: 'pushing'; from: number; to: number };

type PageState = 'active' | 'leaving' | 'hidden';

const clampIndex = (index: number, count: number) =>
  Math.min(Math.max(Math.round(index), 0), Math.max(count - 1, 0));

const pageState = (pages: Pages, index: number): PageState => {
  if (pages.phase === 'still') return index === pages.active ? 'active' : 'hidden';

  if (index === pages.to) return 'active';

  return index === pages.from ? 'leaving' : 'hidden';
};

function StatusBar({ time }: { time: string }) {
  return (
    <div aria-hidden className="lg-phone-status">
      <span className="lg-phone-time">{time}</span>
      <span className="lg-phone-signals">
        <svg height="12" viewBox="0 0 18 12" width="18">
          {[0, 1, 2, 3].map((bar) => (
            <rect
              key={bar}
              fill="currentColor"
              height={4 + bar * 2.6}
              rx="1"
              width="3.2"
              x={bar * 4.8}
              y={12 - 4 - bar * 2.6}
            />
          ))}
        </svg>
        <svg height="12" viewBox="0 0 17 12" width="17">
          <path
            d="M1.7 4.5a9.8 9.8 0 0 1 13.6 0M4.3 7.1a6.1 6.1 0 0 1 8.4 0"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2.1"
          />
          <circle cx="8.5" cy="10.1" fill="currentColor" r="1.7" />
        </svg>
        <svg height="13" viewBox="0 0 28 13" width="28">
          <rect
            fill="none"
            height="12"
            rx="3.8"
            stroke="currentColor"
            strokeOpacity="0.4"
            width="24"
            x="0.5"
            y="0.5"
          />
          <rect fill="currentColor" height="8" rx="2.2" width="17" x="2.5" y="2.5" />
          <path d="M26.4 4.4v4.2a2.2 2.2 0 0 0 0-4.2Z" fill="currentColor" fillOpacity="0.45" />
        </svg>
      </span>
    </div>
  );
}

/**
 * A phone frame with no brand marks: a metal band, a black border, side keys and a camera. Its
 * screen lays live React content out at `resolution` CSS pixels wide (402, a 6.3-inch phone's
 * width in points) and scales it to fit, so glass on the screen bends the screen's own
 * wallpaper. It can switch between screens with a push, hold a 3D tilt and lean toward a mouse
 * pointer.
 */
export const GlassPhone = forwardRef<HTMLElement, GlassPhoneProps>(
  (
    {
      activeScreen = 0,
      camera = 'pill',
      children,
      className,
      finish = 'black',
      followPointer = false,
      glare = true,
      resolution = SCREEN_WIDTH,
      screens,
      statusBar = {},
      style,
      tilt,
      transition = 'push',
      wallpaper,
      ...rest
    },
    forwardedRef,
  ) => {
    const count = screens?.length ?? 0;
    const target = clampIndex(activeScreen, count);
    const [pages, setPages] = useState<Pages>({ phase: 'still', active: target });
    const current = pages.phase === 'still' ? pages.active : pages.to;

    // A new screen pushes in from where the last push was heading, or switches at once.
    if (target !== current) {
      const push = transition === 'push' && typeof window !== 'undefined' && !motionReduced();

      setPages(
        push ? { phase: 'pushing', from: current, to: target } : { phase: 'still', active: target },
      );
    }

    const pageRefs = useRef<Array<HTMLDivElement | null>>([]);
    const shadeRef = useRef<HTMLSpanElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);
    const screenRef = useRef<HTMLDivElement>(null);
    const displayRef = useRef<HTMLDivElement>(null);
    const lean = followPointer === false ? 0 : Math.max(0, followPointer);
    const solid = tilt !== undefined || lean > 0;
    const { ref: viewRef, inView } = useInView<HTMLElement>();
    const ref = useMemo(() => mergeRefs(viewRef, forwardedRef), [viewRef, forwardedRef]);

    useLayoutEffect(() => {
      if (pages.phase !== 'pushing') return;

      const entering = pageRefs.current[pages.to];
      const leaving = pageRefs.current[pages.from];
      const shade = shadeRef.current;

      if (!entering || !leaving || !shade) {
        setPages({ phase: 'still', active: pages.to });

        return;
      }

      const forward = pages.to > pages.from;

      const easing =
        getComputedStyle(entering).getPropertyValue('--lg-ease-out').trim() ||
        'cubic-bezier(0.32, 0.72, 0, 1)';

      const timing = { duration: PUSH_DURATION, easing };

      const running = [
        entering.animate(
          [{ transform: `translateX(${forward ? '100%' : BACK_SHIFT})` }, { transform: 'none' }],
          timing,
        ),
        leaving.animate(
          [{ transform: 'none' }, { transform: `translateX(${forward ? BACK_SHIFT : '100%'})` }],
          timing,
        ),
        shade.animate(
          forward ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
          {
            ...timing,
            easing: 'linear',
          },
        ),
      ];

      running[0].onfinish = () => setPages({ phase: 'still', active: pages.to });

      return () => running.forEach((animation) => animation.cancel());
    }, [pages]);

    // Firefox can't divide the screen's width by a length in CSS, so there the screen is
    // measured before the first paint and on every resize. The computed width keeps the
    // fraction of a pixel that clientWidth rounds away.
    useLayoutEffect(() => {
      const screen = screenRef.current;
      const display = displayRef.current;

      if (!screen || !display || CSS.supports('scale', 'tan(atan2(100cqi, 402px))')) return;

      const fit = () => {
        const width = parseFloat(getComputedStyle(screen).width);

        display.style.setProperty('--lg-phone-scale', String(width / resolution));
        display.dataset.fitted = '';
      };

      fit();

      const observer = new ResizeObserver(fit);

      observer.observe(screen);

      return () => observer.disconnect();
    }, [resolution]);

    // The lean eases toward its aim each frame, and back to rest when the pointer leaves the
    // window, the phone leaves the screen or motion is reduced.
    useEffect(() => {
      const body = bodyRef.current;

      if (!body || lean === 0 || !inView) return;

      const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
      const aim = { x: 0, y: 0 };
      const now = { x: 0, y: 0 };

      const loop = createFrameLoop((dt) => {
        const step = 1 - (1 - LEAN_EASE) ** (dt * 60);

        now.x += (aim.x - now.x) * step;
        now.y += (aim.y - now.y) * step;
        body.style.setProperty('--lg-phone-lean-x', `${now.x.toFixed(3)}deg`);
        body.style.setProperty('--lg-phone-lean-y', `${now.y.toFixed(3)}deg`);

        return Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) > 0.01;
      });

      const point = (x: number, y: number) => {
        aim.x = x;
        aim.y = y;
        loop.start();
      };

      const move = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse' || !fine.matches || motionReduced()) {
          point(0, 0);

          return;
        }

        const box = body.getBoundingClientRect();
        const across = (event.clientX - (box.left + box.width / 2)) / (window.innerWidth / 2);
        const down = (event.clientY - (box.top + box.height / 2)) / (window.innerHeight / 2);
        const clamp = (value: number) => Math.min(Math.max(value, -1), 1);

        point(-clamp(down) * lean, clamp(across) * lean);
      };

      const leave = (event: PointerEvent) => {
        if (!event.relatedTarget) point(0, 0);
      };

      window.addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerout', leave);

      return () => {
        window.removeEventListener('pointermove', move);
        document.removeEventListener('pointerout', leave);
        loop.stop();
        body.style.removeProperty('--lg-phone-lean-x');
        body.style.removeProperty('--lg-phone-lean-y');
      };
    }, [inView, lean]);

    const height = (resolution * 874) / SCREEN_WIDTH;
    const forward = pages.phase === 'pushing' && pages.to > pages.from;

    // SAFETY: CSSProperties has no custom-property index; these add string-valued properties.
    const rootStyle = {
      ...style,
      '--lg-phone-resolution': `${resolution}px`,
      '--lg-phone-tilt-x': `${tilt?.x ?? 0}deg`,
      '--lg-phone-tilt-y': `${tilt?.y ?? 0}deg`,
      '--lg-phone-tilt-z': `${tilt?.z ?? 0}deg`,
    } as CSSProperties;

    return (
      <figure
        ref={ref}
        className={clsx('lg-phone', className)}
        data-camera={camera}
        data-finish={finish}
        data-screen={current}
        data-solid={solid ? '' : undefined}
        style={rootStyle}
        {...rest}
      >
        <div className="lg-phone-stage">
          <div ref={bodyRef} className="lg-phone-body">
            {solid
              ? EDGE_STYLES.map((edgeStyle, index) => (
                  <span key={index} aria-hidden className="lg-phone-edge" style={edgeStyle} />
                ))
              : null}
            <span aria-hidden className="lg-phone-keys" data-side="left" />
            <span aria-hidden className="lg-phone-keys" data-side="right" />
            <div className="lg-phone-bezel">
              <div ref={screenRef} className="lg-phone-screen">
                <div
                  ref={displayRef}
                  className="lg-phone-display"
                  data-direction={
                    pages.phase === 'pushing' ? (forward ? 'forward' : 'back') : undefined
                  }
                  style={{ height, width: resolution }}
                >
                  {wallpaper ? (
                    <div aria-hidden className="lg-phone-wallpaper">
                      {wallpaper}
                    </div>
                  ) : null}
                  {screens?.map((screen, index) => {
                    const state = pageState(pages, index);
                    const shown = state === 'active';

                    return (
                      <div
                        key={index}
                        ref={(node) => {
                          pageRefs.current[index] = node;
                        }}
                        aria-hidden={shown ? undefined : true}
                        className="lg-phone-page"
                        data-state={state}
                        inert={!shown}
                      >
                        {screen}
                      </div>
                    );
                  })}
                  {screens ? (
                    <span
                      ref={shadeRef}
                      aria-hidden
                      className="lg-phone-shade"
                      data-on={pages.phase === 'pushing' ? '' : undefined}
                    />
                  ) : null}
                  {screens ? (
                    children ? (
                      <div className="lg-phone-overlay">{children}</div>
                    ) : null
                  ) : (
                    <div className="lg-phone-page" data-state="active">
                      {children}
                    </div>
                  )}
                  {statusBar === false ? null : <StatusBar time={statusBar.time ?? '9:41'} />}
                  <span aria-hidden className="lg-phone-camera">
                    <span className="lg-phone-lens" />
                  </span>
                </div>
                {glare ? <span aria-hidden className="lg-phone-glare" /> : null}
              </div>
            </div>
          </div>
        </div>
      </figure>
    );
  },
);

GlassPhone.displayName = 'GlassPhone';
