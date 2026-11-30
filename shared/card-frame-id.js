export function cardFrameId(slot) {
  switch (slot?.split('/')[0]) {
    case 'C1_10': return 'bushi.v1';
    case 'C1_4': return 'arcanist.v1';
    case 'C1_0': return 'fighter.v1';
    default: return 'neutral.v1';
  }
}
