import { ARROW_MARKER_ATTRIBUTES, ARROW_PATH_D } from '@/lib/canvas';

import { EDGE_ARROW_MARKER_ID, EDGE_STROKE } from '../consts';

export const EdgeMarkers = () => (
  <svg aria-hidden width="0" height="0" className="absolute overflow-hidden">
    <defs>
      <marker id={EDGE_ARROW_MARKER_ID} {...ARROW_MARKER_ATTRIBUTES}>
        <path d={ARROW_PATH_D} fill={EDGE_STROKE} />
      </marker>
    </defs>
  </svg>
);
