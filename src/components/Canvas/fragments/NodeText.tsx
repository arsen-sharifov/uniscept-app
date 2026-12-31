'use client';

import { clsx } from 'clsx';
import type { Ref } from 'react';

import type { IRichTextDocument } from '@interfaces';

import { RichText } from '@/components/RichText';
import { useTranslations } from '@/i18n';

interface INodeTextProps {
  ref: Ref<HTMLDivElement>;
  label: string;
  richLabel?: IRichTextDocument;
  isFolded: boolean;
}

export const NodeText = ({ ref, label, richLabel, isFolded }: INodeTextProps) => {
  const t = useTranslations();
  const hasLabel = label.trim().length > 0;

  return (
    <RichText
      ref={ref}
      text={hasLabel ? label : t.platform.canvas.node.placeholder}
      document={hasLabel ? richLabel : undefined}
      className={clsx(
        'min-w-0 flex-1 font-grotesk text-[13.5px] leading-[1.55] font-medium tracking-tight break-words whitespace-pre-wrap select-none',
        hasLabel ? 'text-[color:var(--text-strong)]' : 'text-[color:var(--text-subtle)]',
        hasLabel && isFolded && 'line-clamp-10',
      )}
    />
  );
};
