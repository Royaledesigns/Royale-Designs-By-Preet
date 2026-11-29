'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

// The photo inside a grid card. `src` is the small thumbnail; if it ever
// fails to load (deleted, not created yet, storage hiccup) this quietly
// swaps to the full-size `fallback` photo instead of showing a broken
// image — so a thumbnail problem can never leave a gap on the shop page.
export default function CardImage({ src, fallback, alt, sizes, className, priority }) {
  const [current, setCurrent] = useState(src);
  const ref = useRef(null);

  const fallBack = () => {
    if (fallback && current !== fallback) setCurrent(fallback);
  };

  // An error that fired before this component hydrated would be missed by
  // onError, so check once on mount too.
  useEffect(() => {
    const el = ref.current;
    if (el && el.complete && el.naturalWidth === 0) fallBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Image
      ref={ref}
      src={current}
      alt={alt}
      fill
      sizes={sizes}
      className={className}
      priority={priority}
      onError={fallBack}
    />
  );
}
