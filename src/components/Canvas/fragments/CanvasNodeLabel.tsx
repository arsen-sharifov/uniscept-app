'use client';

import type { IRichTextDocument } from '@interfaces';

import { useTranslations } from '@/i18n';

import { useExpandableLabel } from '../hooks';
import { CommentsButton } from './CommentsButton';
import { ExpandToggle } from './ExpandToggle';
import { NodeLabelEditor } from './NodeLabelEditor';
import { NodeText } from './NodeText';

interface ICanvasNodeLabelProps {
  id: string;
  label: string;
  richLabel?: IRichTextDocument;
  isEditing: boolean;
  measured: boolean;
  commentCount: number;
}

export const CanvasNodeLabel = ({ id, label, richLabel, isEditing, measured, commentCount }: ICanvasNodeLabelProps) => {
  const t = useTranslations();
  const hasLabel = label.trim().length > 0;
  const { labelRefCallback, expanded, expandable, toggleExpanded } = useExpandableLabel(hasLabel);

  return (
    <>
      <div className="flex min-w-0 items-start gap-2">
        {isEditing ? (
          <NodeLabelEditor
            id={id}
            label={label}
            richLabel={richLabel}
            measured={measured}
            ariaLabel={t.platform.canvas.node.labelAriaLabel}
            className="text-[13.5px] leading-[1.55] font-medium pointer-coarse:text-[16px]"
            placeholder={t.platform.canvas.node.placeholder}
            signalLabelled
          />
        ) : (
          <NodeText ref={labelRefCallback} label={label} richLabel={richLabel} isFolded={!expanded} />
        )}

        {!isEditing && (
          <CommentsButton nodeId={id} count={commentCount} revealClassName="group-hover/node:opacity-100" />
        )}
      </div>

      {!isEditing && expandable && <ExpandToggle expanded={expanded} onToggle={toggleExpanded} />}
    </>
  );
};
