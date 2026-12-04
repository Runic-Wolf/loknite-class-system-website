import type { CardClassIdentity, CardClassIdentityState } from './card-editor-workflow-model';
import styles from './CardClassIdentityPlate.module.css';

type Props = Omit<CardClassIdentity, 'state'> & { state: CardClassIdentityState | 'preview' };

const tierMaterial = {
  C1: 'Bronze',
  C2: 'Silver',
  C3: 'Gold',
  SPEC: 'Special',
} as const;

const stateLabel: Record<Props['state'], string> = {
  linked: 'CLASS LINEAGE',
  independent: 'INDEPENDENT CARD',
  unavailable: 'LINKED CLASS',
  missing: 'CLASS DIRECTION NEEDED',
  preview: 'PREVIEW ONLY',
};

export function CardClassIdentityPlate({ state, label, familyName, icon, tier }: Props) {
  const tierLabel = tier ? `${tier} · ${tierMaterial[tier]}` : null;
  const detail = state === 'linked' && tierLabel
    ? `${tierLabel}${familyName ? ` · ${familyName} family` : ''}`
    : state === 'independent' ? 'No class frame or class-specific direction'
      : state === 'unavailable' ? 'Existing link is outside the current class catalog'
        : state === 'preview' ? 'This preview is not linked to a saved class'
          : 'Choose a class tier or mark the card independent';

  return <div className={styles.identityPlate} data-state={state} data-tier={tier ?? undefined}
    aria-label={`${stateLabel[state]}: ${label}${tierLabel ? `, ${tierLabel}` : ''}`}>
    <span className={styles.identityCrest} aria-hidden="true">
      {icon ? <img src={icon} alt="" width="38" height="38" /> : <span>{state === 'independent' ? '◇' : state === 'missing' ? '✦' : '◈'}</span>}
    </span>
    <span className={styles.identityCopy}>
      <small>{stateLabel[state]}</small>
      <strong>{label}</strong>
      <span>{detail}</span>
    </span>
    {tier && tierLabel && <span className={styles.tierSeal} aria-hidden="true">
      <b>{tier}</b><small>{tierMaterial[tier]}</small>
    </span>}
  </div>;
}
