import React from 'react';

export default function ConcertPhoto({ festival = false }) {
  const photo = festival ? 'festival' : 'audience';
  const smallWidth = festival ? 700 : 950;
  const fullWidth = festival ? 1440 : 2200;

  return (
    <div className="concert-photo" aria-hidden="true">
      <svg width="0" height="0">
        <filter id="concert-colors" colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.05 0.17 0.33 0.56 0.84" />
            <feFuncG type="table" tableValues="0.03 0.09 0.19 0.40 0.77" />
            <feFuncB type="table" tableValues="0.14 0.45 0.84 1 1" />
          </feComponentTransfer>
        </filter>
      </svg>
      <img
        src={'/media/' + photo + '.webp'}
        srcSet={`/media/${photo}-small.webp ${smallWidth}w, /media/${photo}.webp ${fullWidth}w`}
        sizes="100vw"
        alt=""
        fetchPriority="high"
      />
    </div>
  );
}
