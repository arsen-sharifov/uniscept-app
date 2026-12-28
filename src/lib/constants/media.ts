export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export const COARSE_POINTER_QUERY = '(pointer: coarse)';
export const NARROW_SCREEN_QUERY = '(max-width: 599px)';
export const COMPACT_SCREEN_QUERY = `${NARROW_SCREEN_QUERY}, ${COARSE_POINTER_QUERY} and (max-width: 743px), ${COARSE_POINTER_QUERY} and (max-height: 500px)`;
export const TOUCH_LAYOUT_QUERY = `${NARROW_SCREEN_QUERY}, ${COARSE_POINTER_QUERY}`;
