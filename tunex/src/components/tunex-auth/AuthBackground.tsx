"use client";

import * as React from "react";

/**
 * Animated background for the TuneX Admin Portal — original composition:
 * a slowly drifting conic gradient, four floating glow orbs (cyan, purple,
 * violet, cyan), a lightweight CSS particle field, and a film-grain noise
 * overlay. Purely decorative and non-interactive.
 */
export function AuthBackground() {
  // Deterministic particle set so SSR and client markup match.
  const particles = React.useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const seed = (i * 9301 + 49297) % 233280;
        const rnd = seed / 233280;
        return {
          left: `${(rnd * 100).toFixed(2)}%`,
          size: `${(2 + rnd * 3).toFixed(1)}px`,
          duration: `${(9 + rnd * 12).toFixed(1)}s`,
          delay: `${(rnd * 14).toFixed(1)}s`,
        };
      }),
    []
  );

  return (
    <>
      <div aria-hidden className="tx-bg-gradient" />
      <div aria-hidden className="tx-orb tx-orb--red" />
      <div aria-hidden className="tx-orb tx-orb--purple" />
      <div aria-hidden className="tx-orb tx-orb--magenta" />
      <div aria-hidden className="tx-orb tx-orb--violet" />
      <div aria-hidden className="tx-orb tx-orb--cyan" />

      <div aria-hidden className="tx-particles">
        {particles.map((p, i) => (
          <span
            key={i}
            className="tx-particle"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      <div aria-hidden className="tx-noise" />
    </>
  );
}
