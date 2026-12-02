const LOGO = { src: '/assets/paw-promise/brand/logo-original.svg', width: 610, height: 400 };

interface LogoProps {
  /** Display width in px. Height follows the original aspect ratio. */
  width: number;
  /** Alt text. Pass '' when the brand name is shown as text right next to it. */
  alt: string;
  className?: string;
}

/**
 * The original Paw Promise logo (logo/Paw_Promise_Logo.svg), served unmodified.
 * Never recolour, redraw, crop or add borders/shadows. Width only; height stays auto.
 */
export function Logo({ width, alt, className = '' }: LogoProps) {
  return (
    <img src={LOGO.src} alt={alt} width={LOGO.width} height={LOGO.height} style={{ width, height: 'auto' }} className={className} />
  );
}
