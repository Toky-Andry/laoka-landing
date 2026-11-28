'use client';
import { useEffect, useRef, useState } from 'react';
import type { CutSceneHandle } from '@/lib/three-cut-scene';

export default function CutScene() {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let handle: CutSceneHandle | undefined;

    import('@/lib/three-cut-scene')
      .then(({ mountCutScene }) => mountCutScene(el))
      .then((h) => {
        if (dead) {
          h.dispose();
          return;
        }
        handle = h;
        setReady(true);
      })
      .catch(() => {
        if (!dead) setFailed(true);
      });

    return () => {
      dead = true;
      handle?.dispose();
    };
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[1080px] px-2 sm:px-4">
      <div
        ref={host}
        className={`aspect-[4/3] w-full transition-opacity duration-1000 ease-out md:aspect-[16/9] ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <p className="sr-only">
        Un couteau tranche une côtelette de bœuf sur un planchot en bois, puis coupe un citron en
        deux. Autour sont disposées des tranches de pastèque et des tomates cerises coupées en
        deux ; une carafe de jus d’ananas et des morceaux d’ananas flottent au-dessus du planchot.
      </p>

      {failed && (
        <div className="absolute inset-0 grid place-items-center px-8 text-center text-sm text-ink/50">
          L’animation ne peut pas s’afficher sur ce navigateur.
        </div>
      )}
    </div>
  );
}
