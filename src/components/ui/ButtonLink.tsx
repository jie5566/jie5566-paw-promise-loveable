import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

type Variant = 'primary' | 'secondary' | 'pill' | 'quiet';

const base =
  'inline-flex min-h-tap items-center justify-center gap-2 rounded-button border-2 border-charcoal ' +
  'px-6 py-3 text-center font-semibold text-charcoal no-underline transition-[background-color,filter,transform] duration-150 ' +
  'active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<Variant, string> = {
  // Mustard is reserved for primary actions; Charcoal outline per BRAND_UPDATE.md.
  primary: 'bg-mustard hover:brightness-[0.94]',
  secondary: 'bg-white hover:bg-white/70',
  // Start-screen style matching the founder's artwork: borderless mustard pill.
  pill: 'border-transparent! bg-mustard rounded-full! hover:brightness-[0.94]',
  quiet: 'border-transparent! bg-transparent underline underline-offset-4 hover:bg-white/50 px-3!',
};

export function ButtonLink({ variant = 'primary', className = '', ...props }: LinkProps & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...props} />;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props} />;
}
