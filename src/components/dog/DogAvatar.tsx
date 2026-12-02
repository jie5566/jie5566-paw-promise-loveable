import { photoOf, type Dog } from '../../data/dogs';
import { useLocale } from '../../i18n/LocaleProvider';

/** Round photo of a dog (demo dogs: a cut-out from Hundstallet's photo). Without a photo: the dog's initial. */
export function DogAvatar({ dog, size = 96, className = '', decorative = false }: { dog: Pick<Dog, 'id' | 'name' | 'media'>; size?: number; className?: string; decorative?: boolean }) {
  const { t, f } = useLocale();
  const src = photoOf(dog);
  const ring = 'shrink-0 rounded-full bg-blue-grey ring-4 ring-white shadow-[0_6px_18px_-8px_rgb(39_49_58/0.45)]';
  if (!src)
    return (
      <span
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : f(t.dogs.photoAlt, { name: dog.name })}
        aria-hidden={decorative || undefined}
        className={`${ring} grid place-items-center font-heading font-semibold text-charcoal ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.42 }}
      >
        {dog.name.charAt(0)}
      </span>
    );
  return (
    <img
      src={src}
      width={size}
      height={size}
      alt={decorative ? '' : f(t.dogs.photoAlt, { name: dog.name })}
      loading="lazy"
      decoding="async"
      className={`${ring} object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
