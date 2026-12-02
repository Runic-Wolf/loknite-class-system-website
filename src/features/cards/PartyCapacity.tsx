import { PARTY_CLASS_LIMIT } from '../../../shared/party-class-limit.js';
import styles from './PartyCapacity.module.css';

export type PartyCapacityMember = {
  id: string;
  name: string;
  tier: string;
  familyName: string;
  familyIcon: string | null;
};

export function PartyCapacity({ members }: { members: PartyCapacityMember[] }) {
  const visibleMembers = members.slice(0, PARTY_CLASS_LIMIT);
  const tierLabel = (tier: string) => tier === 'SPEC' ? 'C3' : tier;

  return <div className={styles.capacity} role="group" aria-label={`${visibleMembers.length} of ${PARTY_CLASS_LIMIT} classes selected for comparison`}>
    <div className={styles.slots}>
      {Array.from({ length: PARTY_CLASS_LIMIT }, (_, index) => {
        const member = visibleMembers[index];
        const label = member
          ? `Slot ${index + 1}: ${member.familyName}, ${tierLabel(member.tier)} ${member.name}`
          : `Slot ${index + 1}: empty`;

        return <span className={styles.slot} data-tier={member ? tierLabel(member.tier) : undefined} data-empty={!member ? 'true' : undefined} role="img" aria-label={label} title={label} key={member?.id ?? `empty-${index}`}>
          {member?.familyIcon
            ? <img src={member.familyIcon} alt="" width="24" height="24" />
            : member ? <span className={styles.fallback} aria-hidden="true">◇</span>
              : <span className={styles.emptyMark} aria-hidden="true">+</span>}
        </span>;
      })}
    </div>
    <span className={styles.count} aria-hidden="true"><b>{visibleMembers.length}</b><i>/</i>{PARTY_CLASS_LIMIT}</span>
  </div>;
}
