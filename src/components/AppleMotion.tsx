import React, { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
  useMotionTemplate,
} from 'motion/react';

export const APPLE_EASE = [0.16, 1, 0.3, 1] as const;

interface AppleInteractiveCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  href?: string;
  target?: string;
  rel?: string;
  ariaLabel?: string;
  title?: string;
  testId?: string;
  tiltStrength?: number;
  glowRadius?: number;
}

/**
 * Apple-style tactile surface card:
 * - Smooth damped 3D spring tilt following cursor position
 * - Crisp monochrome titanium specular sheen tracking the pointer
 * - Compositor-only transforms and GPU radial overlay, respecting prefers-reduced-motion
 */
export const AppleInteractiveCard: React.FC<AppleInteractiveCardProps> = ({
  children,
  className = '',
  onClick,
  href,
  target,
  rel,
  ariaLabel,
  title,
  testId,
  tiltStrength = 3.2,
  glowRadius = 260,
}) => {
  const cardRef = useRef<HTMLElement | null>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(-999);
  const mouseY = useMotionValue(-999);
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);

  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 24, mass: 0.5 });

  const sheenBg = useMotionTemplate`radial-gradient(${glowRadius}px circle at ${mouseX}px ${mouseY}px, rgba(255, 255, 255, 0.10), transparent 72%)`;
  const lightSheenBg = useMotionTemplate`radial-gradient(${glowRadius}px circle at ${mouseX}px ${mouseY}px, rgba(0, 113, 227, 0.06), transparent 72%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mouseX.set(x);
    mouseY.set(y);

    const nx = (x / Math.max(1, rect.width) - 0.5) * 2;
    const ny = (y / Math.max(1, rect.height) - 0.5) * 2;
    rawRotateY.set(nx * tiltStrength);
    rawRotateX.set(-ny * tiltStrength);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse') return;
    setHovered(true);
    handlePointerMove(e);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const motionProps = {
    ref: cardRef as any,
    onPointerEnter: handlePointerEnter,
    onPointerMove: handlePointerMove,
    onPointerLeave: handlePointerLeave,
    whileHover: reducedMotion ? undefined : { scale: 1.012 },
    whileTap: reducedMotion ? undefined : { scale: 0.99 },
    transition: { duration: 0.2, ease: APPLE_EASE },
    style: reducedMotion
      ? undefined
      : {
          transformPerspective: 950,
          rotateX,
          rotateY,
          willChange: 'transform',
        },
    className: `relative w-full overflow-hidden ${className}`,
  };

  const overlays = !reducedMotion && (
    <>
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block transition-opacity duration-200"
        style={{ background: sheenBg, opacity: hovered ? 1 : 0 }}
      />
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:hidden transition-opacity duration-200"
        style={{ background: lightSheenBg, opacity: hovered ? 1 : 0 }}
      />
    </>
  );

  if (href) {
    return (
      <motion.a
        {...motionProps}
        className={`flex flex-col ${motionProps.className}`}
        href={href}
        target={target}
        rel={rel}
        aria-label={ariaLabel}
        title={title}
        data-testid={testId}
      >
        {overlays}
        <div className="relative z-10 flex-1 h-full flex flex-col justify-between">{children}</div>
      </motion.a>
    );
  }

  if (onClick) {
    return (
      <motion.button
        {...motionProps}
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        title={title}
        data-testid={testId}
      >
        {overlays}
        <div className="relative z-10 w-full h-full">{children}</div>
      </motion.button>
    );
  }

  return (
    <motion.div {...motionProps} data-testid={testId}>
      {overlays}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
};

interface AppleMagneticButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

/**
 * Apple-grade magnetic CTA button: subtly tracks the pointer within a tight 5px radius
 * with tactile press feedback.
 */
export const AppleMagneticButton: React.FC<AppleMagneticButtonProps> = ({
  children,
  onClick,
  className = '',
  type = 'button',
  disabled = false,
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  const reducedMotion = Boolean(useReducedMotion());
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 22, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 22, mass: 0.4 });

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reducedMotion || disabled || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    rawX.set(Math.max(-1, Math.min(1, dx)) * 5);
    rawY.set(Math.max(-1, Math.min(1, dy)) * 4);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      whileHover={reducedMotion || disabled ? undefined : { scale: 1.025 }}
      whileTap={reducedMotion || disabled ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.16, ease: APPLE_EASE }}
      style={reducedMotion ? undefined : { x, y }}
      className={className}
    >
      {children}
    </motion.button>
  );
};

interface AppleScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * Scroll-triggered editorial reveal using compositor-only transform + opacity.
 */
export const AppleScrollReveal: React.FC<AppleScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  yOffset = 22,
}) => {
  const reducedMotion = Boolean(useReducedMotion());

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: APPLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
