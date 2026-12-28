import { cn } from '@/lib/utils';

/**
 * Official NexHire brand mark (NH monogram + graduation cap & momentum swoosh).
 * Automatically swaps between crisp white-on-dark and black-on-light artwork via CSS `dark:`.
 */
export const BrandMark = ({ size = 32, className }) => (
  <span className={cn('inline-flex items-center justify-center shrink-0 select-none', className)}>
    <img
      src="/brand/nexhire-logo-light.png"
      alt="NexHire"
      draggable={false}
      style={{ height: size, width: 'auto' }}
      className="block dark:hidden object-contain"
    />
    <img
      src="/brand/nexhire-logo-dark.png"
      alt="NexHire"
      draggable={false}
      style={{ height: size, width: 'auto' }}
      className="hidden dark:block object-contain"
    />
  </span>
);

/**
 * Official NexHire custom NEXHIRE wordmark artwork (auto light/dark swap).
 */
export const BrandWordmark = ({ height = 20, className }) => (
  <span className={cn('inline-flex items-center justify-center shrink-0 select-none', className)}>
    <img
      src="/brand/nexhire-text-light.png"
      alt="NexHire"
      draggable={false}
      style={{ height, width: 'auto' }}
      className="block dark:hidden object-contain"
    />
    <img
      src="/brand/nexhire-text-dark.png"
      alt="NexHire"
      draggable={false}
      style={{ height, width: 'auto' }}
      className="hidden dark:block object-contain"
    />
  </span>
);

/**
 * Official NexHire logo displaying only the clean NH monogram mark.
 * Used uniformly across Navbar, Sidebar, Login, and Register pages.
 */
export const BrandLogo = ({ size = 30, className }) => (
  <BrandMark size={size} className={className} />
);

export default BrandLogo;
