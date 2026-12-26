'use client';

import { REDUCED_MOTION_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';

export const useReducedMotion = (): boolean => useMediaQuery(REDUCED_MOTION_QUERY);
