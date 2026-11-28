'use client';

import { ConfirmDialog } from '@/components/Modal';
import { useTranslations } from '@/i18n';
import { useCanvasStore } from '@/lib/stores';

export const AnswerChangeDialog = () => {
  const t = useTranslations();

  const pending = useCanvasStore((state) => state.pendingAnswerChange);
  const confirmAnswerChange = useCanvasStore((state) => state.confirmAnswerChange);
  const cancelAnswerChange = useCanvasStore((state) => state.cancelAnswerChange);

  const copy = {
    valid: { title: t.platform.canvas.answerChange.validTitle, confirm: t.platform.canvas.context.markValid },
    invalid: { title: t.platform.canvas.answerChange.invalidTitle, confirm: t.platform.canvas.context.markInvalid },
    unmark: { title: t.platform.canvas.answerChange.unmarkTitle, confirm: t.platform.canvas.context.unmarkAnswer },
  }[pending?.change ?? 'invalid'];

  return (
    <ConfirmDialog
      open={pending !== null}
      title={copy.title}
      message={t.platform.canvas.answerChange.message}
      confirmLabel={copy.confirm}
      cancelLabel={t.platform.canvas.answerChange.cancel}
      onConfirm={confirmAnswerChange}
      onCancel={cancelAnswerChange}
    />
  );
};
