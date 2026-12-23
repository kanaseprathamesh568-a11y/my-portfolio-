import { useRef, type PointerEvent } from "react";
import { input } from "../scene/sim";

const R = 46;

// On-screen stick for touch screens: up and down set the throttle, left and right steer.
export function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);

  const move = (e: PointerEvent) => {
    const b = base.current!.getBoundingClientRect();
    let dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx *= R / d;
      dy *= R / d;
    }
    input.joyX = dx / R;
    input.joyY = -dy / R;
    knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const end = () => {
    active.current = null;
    input.joyX = 0;
    input.joyY = 0;
    knob.current!.style.transform = "";
  };

  return (
    <div
      ref={base}
      className="joy"
      role="application"
      aria-label="Steering stick: drag up to go forward, left or right to steer"
      onPointerDown={(e) => {
        active.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => active.current === e.pointerId && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div ref={knob} className="knob" />
    </div>
  );
}
