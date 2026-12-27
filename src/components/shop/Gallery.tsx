"use client";

import { useState } from "react";
import Photo from "./Photo";

export default function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="sh-gallery">
      <div className="sh-pic">
        <Photo src={photos[i]} alt={`${name}の写真${i + 1}`} eager />
      </div>
      {photos.length > 1 && (
        <div className="sh-thumbs">
          {photos.map((p, k) => (
            <button key={p} type="button" aria-label={`写真${k + 1}を見る`} aria-pressed={i === k} onClick={() => setI(k)}>
              <Photo src={p} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
