import { useEffect, useState, type FocusEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import type { CardRow } from './types';
import styles from './CardGalleryTooltip.module.css';

export const CARD_GALLERY_TOOLTIP_ID = 'gallery-card-tooltip';

export type CardGalleryTooltipState = {
  row: CardRow;
  left: number;
  top: number;
  above: boolean;
} | null;

export function useCardGalleryTooltip() {
  const [tooltip, setTooltip] = useState<CardGalleryTooltipState>(null);

  useEffect(() => {
    const hide = () => setTooltip(null);
    window.addEventListener('resize', hide);
    document.addEventListener('scroll', hide, true);
    return () => {
      window.removeEventListener('resize', hide);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);

  function showTooltip(event: MouseEvent<HTMLAnchorElement> | FocusEvent<HTMLAnchorElement>, row: CardRow) {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 16);
    const center = Math.max(width / 2 + 8, Math.min(rect.left + rect.width / 2, window.innerWidth - width / 2 - 8));
    const belowSpace = window.innerHeight - rect.bottom;
    const above = belowSpace < 270 && rect.top > 220;
    setTooltip({ row, left: center, top: above ? Math.max(12, rect.top - 9) : Math.min(rect.bottom + 9, window.innerHeight - 12), above });
  }

  return {
    tooltip,
    showTooltip,
    hideTooltip: () => setTooltip(null),
  };
}

export function CardGalleryTooltip({ tooltip }: { tooltip: CardGalleryTooltipState }) {
  if (!tooltip) return null;

  return createPortal(<div
    id={CARD_GALLERY_TOOLTIP_ID}
    role="tooltip"
    className={styles.tooltip}
    data-above={tooltip.above ? 'true' : undefined}
    style={{ left: tooltip.left, top: tooltip.top }}
  >
    <strong>{tooltip.row.name || 'Untitled card'}</strong>
    <span>{tooltip.row.type || 'Free Note'} · {tooltip.row.element || 'Neutral'} · Cost {tooltip.row.cost || '0'}</span>
    <p>{tooltip.row.ruleTextPreview || 'No rules written yet.'}</p>
  </div>, document.body);
}
