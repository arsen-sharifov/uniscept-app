'use client';

import type { NodeProps } from '@xyflow/react';
import { clsx } from 'clsx';
import { ArrowUpRight } from 'lucide-react';
import type { MouseEvent } from 'react';

import type { TReferenceNode } from '@interfaces';

import { SmartTooltip } from '@/components/Tooltip';
import { useTranslations } from '@/i18n';
import { buildReferenceTargetUrl } from '@/lib/canvas/actions';
import { leaveActiveField } from '@/lib/utils';

import { useExpandableLabel, useOpenReference } from '../hooks';
import { AuthorStamp } from './AuthorStamp';
import { ExpandToggle } from './ExpandToggle';
import { NodeBand } from './NodeBand';
import { NodeHandles } from './NodeHandles';
import { NodeText } from './NodeText';

export const ReferenceNode = ({ data, selected }: NodeProps<TReferenceNode>) => {
  const t = useTranslations();
  const openReference = useOpenReference();
  const { sourceNodeLabel, sourceNodeRichLabel, sourceThreadName, sourceWorkspaceName } = data;

  const isBlocked = buildReferenceTargetUrl(data) === null;
  const hasLabel = sourceNodeLabel.trim().length > 0;

  const { labelRefCallback, expanded, expandable, toggleExpanded } = useExpandableLabel(hasLabel);

  const handleOpen = (event: MouseEvent) => {
    event.stopPropagation();
    if (event.detail > 1) return;

    leaveActiveField();
    openReference(data);
  };

  return (
    <div
      data-export-node
      className={clsx(
        'group/ref relative flex max-w-[260px] min-w-[180px] flex-col overflow-visible rounded-xl border border-[color:var(--border-strong)] bg-[color:var(--surface-elevated)] shadow-[var(--shadow-pip)] transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-px hover:border-[color:var(--ref-border)] hover:shadow-[var(--shadow-card-hover)] motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        selected && 'shadow-[var(--shadow-card-hover)] ring-[1.5px] ring-[color:var(--selection)]',
      )}
    >
      <NodeHandles type="source" isSelected={selected} revealClassName="group-hover/ref:!opacity-100" />

      <div className="flex flex-col gap-1.5 px-4 py-3">
        <NodeBand
          tone="reference"
          label={t.platform.canvas.reference.badge}
          trailing={
            <SmartTooltip content={t.platform.canvas.reference.noAccess} disabled={!isBlocked} className="flex">
              <button
                type="button"
                aria-disabled={isBlocked}
                onClick={handleOpen}
                onMouseDown={(event) => event.stopPropagation()}
                aria-label={
                  isBlocked
                    ? t.platform.canvas.reference.noAccess
                    : t('platform.canvas.reference.openLabel', {
                        name: hasLabel ? sourceNodeLabel : t.platform.canvas.node.placeholder,
                      })
                }
                className={clsx(
                  'touch-target nodrag flex h-4 w-4 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none',
                  isBlocked
                    ? 'cursor-not-allowed'
                    : 'transition-transform duration-150 group-hover/ref:translate-x-px group-hover/ref:-translate-y-px motion-reduce:transition-none motion-reduce:group-hover/ref:translate-x-0 motion-reduce:group-hover/ref:translate-y-0',
                )}
              >
                <ArrowUpRight className={clsx('h-3 w-3', isBlocked && 'opacity-40')} strokeWidth={2.25} />
              </button>
            </SmartTooltip>
          }
        />

        <NodeText ref={labelRefCallback} label={sourceNodeLabel} richLabel={sourceNodeRichLabel} isFolded={!expanded} />

        {expandable && <ExpandToggle expanded={expanded} onToggle={toggleExpanded} />}

        {!isBlocked && (
          <p className="flex items-center gap-1 truncate font-mono-ui text-[10.5px] tracking-[0.04em] text-[color:var(--text-label)]">
            <span className="truncate text-[color:var(--text-subtle)]">
              {sourceWorkspaceName || t.platform.canvas.reference.workspaceFallback}
            </span>
            <span className="text-[color:var(--text-faint)]">/</span>
            <span className="truncate text-[color:var(--text-subtle)]">{sourceThreadName}</span>
          </p>
        )}
      </div>

      <AuthorStamp placement="node" authorId={data.createdBy} createdAt={data.createdAt} className="px-4" />
    </div>
  );
};
