import { useEffect, useState } from 'react';
import { PlayerShipSvg } from './PlayerShipSvg';
import { requestRocketThumbnail } from './threeRocketBuilder';

interface Rocket3DThumbProps {
  variant: number;
  color: string;
  sizeClass?: string;
  alt?: string;
}

export function Rocket3DThumb({
  variant,
  color,
  sizeClass = 'h-8 w-5',
  alt = '3D Rocket Starship',
}: Rocket3DThumbProps) {
  const [thumbSrc, setThumbSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    requestRocketThumbnail(variant, color).then((url) => {
      if (active && url) {
        setThumbSrc(url);
      }
    });
    return () => {
      active = false;
    };
  }, [variant, color]);

  if (!thumbSrc) {
    return (
      <PlayerShipSvg
        variant={variant}
        color={color}
        sizeClass={sizeClass}
        showFlame={false}
      />
    );
  }

  return (
    <img
      src={thumbSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={`${sizeClass} object-contain drop-shadow-[0_4px_10px_rgba(2,6,23,0.85)] select-none`}
    />
  );
}
