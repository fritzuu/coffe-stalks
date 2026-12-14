import type { Transition, Variants } from "framer-motion";

export const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

export const SPRING_STAMP: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 24,
  mass: 0.75,
};

export const SPRING_SHEET: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 34,
  mass: 0.85,
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: EASE_EDITORIAL },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.18, ease: EASE_EDITORIAL },
  },
};

/* Tactile 3D Book Page Flip around Left Spine */
export const pageFlipVariants: Variants = {
  enter: (direction: number) => ({
    rotateY: direction > 0 ? 18 : -24,
    x: direction > 0 ? 34 : -26,
    opacity: 0,
    transformOrigin: "left center",
  }),
  center: {
    rotateY: 0,
    x: 0,
    opacity: 1,
    transformOrigin: "left center",
    transition: {
      duration: 0.42,
      ease: EASE_EDITORIAL,
    },
  },
  exit: (direction: number) => ({
    rotateY: direction > 0 ? -28 : 16,
    x: direction > 0 ? -24 : 30,
    opacity: 0,
    transformOrigin: "left center",
    transition: {
      duration: 0.28,
      ease: EASE_EDITORIAL,
    },
  }),
};

export const bookCoverVariants: Variants = {
  initial: { rotateY: -12, opacity: 0, transformOrigin: "left center" },
  animate: {
    rotateY: 0,
    opacity: 1,
    transformOrigin: "left center",
    transition: { duration: 0.48, ease: EASE_EDITORIAL },
  },
  exit: {
    rotateY: -42,
    opacity: 0,
    transformOrigin: "left center",
    transition: { duration: 0.36, ease: EASE_EDITORIAL },
  },
};

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.03,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.34, ease: EASE_EDITORIAL },
  },
};

export const stepSlideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 44 : -44,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: { duration: 0.28, ease: EASE_EDITORIAL },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -44 : 44,
    opacity: 0,
    transition: { duration: 0.2, ease: EASE_EDITORIAL },
  }),
};
