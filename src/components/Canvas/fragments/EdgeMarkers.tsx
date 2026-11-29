import { EDGE_ENDING_MARKERS, EDGE_KIND_RULES, isEdgeKind } from '@/lib/canvas';

import { EDGE_KIND_STYLES } from '../consts';

export const EdgeMarkers = () => (
  <svg aria-hidden width="0" height="0" className="absolute overflow-hidden">
    <defs>
      {Object.keys(EDGE_KIND_STYLES)
        .filter(isEdgeKind)
        .map((kind) => {
          const { markerId, stroke } = EDGE_KIND_STYLES[kind];
          const { attributes, path } = EDGE_ENDING_MARKERS[EDGE_KIND_RULES[kind].ending];

          return (
            <marker key={kind} id={markerId} {...attributes}>
              <path d={path} fill={stroke} />
            </marker>
          );
        })}
    </defs>
  </svg>
);
