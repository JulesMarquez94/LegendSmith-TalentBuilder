import type { TreeDef } from '../talents/types.ts'

// Made-up abilities so every slot has something to try while playtesting. The damage ones (Bone Spear,
// Soul Siphon) went with the 6 Dec 2026 roster; the ultimate and mobility ones stay until those slots get theirs.
// None have art yet,
// so the builder draws placeholder icons tinted with each tree's color. Replace freely.

// ---------- Cooldown ----------

export const armyOfTheDead: TreeDef = {
  id: 'army-of-the-dead',
  kind: 'cooldown',
  role: 'damage',
  playtest: true,
  color: '#4fb39a',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Army of the Dead',
    castTime: 'Instant',
    range: 'Self',
    cooldown: '2 min cooldown',
    description: 'Summon 6 ghouls that fight for you for 15 sec.',
  },
  talents: [
    // Row 1
    {
      id: 'endless-ranks',
      name: 'Endless Ranks',
      row: 0,
      col: 1,
      maxRank: 3,
      description: 'Army of the Dead summons {1/2/3} more ghouls.',
    },
    {
      id: 'dread-legion',
      name: 'Dread Legion',
      row: 0,
      col: 2,
      maxRank: 3,
      description: 'Your army deals {X/2X/3X}% more damage.',
    },

    // Row 2
    {
      id: 'rise-again',
      name: 'Rise Again',
      row: 1,
      col: 1,
      maxRank: 1,
      requires: 'endless-ranks',
      description: 'Ghouls from your army that die rise again once.',
    },
    {
      id: 'plague-bearers',
      name: 'Plague Bearers',
      row: 1,
      col: 2,
      maxRank: 1,
      requires: 'dread-legion',
      description: "Your army's attacks inflict a random plague.",
    },

    // Row 3
    {
      id: 'deathless',
      name: 'Deathless',
      row: 2,
      col: 1,
      maxRank: 1,
      requires: 'rise-again',
      description: 'While your army is active, you take 20% less damage.',
    },
  ],
}

// ---------- Mobility ----------

export const shadowStep: TreeDef = {
  id: 'shadow-step',
  kind: 'mobility',
  playtest: true,
  color: '#6977ff',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Shadow Step',
    castTime: 'Instant',
    range: '15 range',
    cooldown: '8 sec cooldown',
    description: 'Step through the shadows to a spot up to 15 range away.',
  },
  talents: [
    // Row 1
    {
      id: 'far-step',
      name: 'Far Step',
      row: 0,
      col: 0,
      maxRank: 3,
      description: "Increases Shadow Step's range by {2/4/6}.",
    },
    {
      id: 'quick-step',
      name: 'Quick Step',
      row: 0,
      col: 2,
      maxRank: 2,
      description: "Reduces Shadow Step's cooldown by {0.75/1.5} sec.",
    },

    // Row 2
    {
      id: 'ambush',
      name: 'Ambush',
      row: 1,
      col: 0,
      maxRank: 2,
      requires: 'far-step',
      description: 'Your next attack after Shadow Step deals {15/30}% more damage.',
    },
    {
      id: 'double-step',
      name: 'Double Step',
      row: 1,
      col: 2,
      maxRank: 1,
      requires: 'quick-step',
      description: 'Shadow Step holds 2 charges.',
    },

    // Row 3
    {
      id: 'fade',
      name: 'Fade',
      row: 2,
      col: 1,
      maxRank: 1,
      description: 'Shadow Step makes you untargetable for 1 sec.',
    },
  ],
}

export const wraithWalk: TreeDef = {
  id: 'wraith-walk',
  kind: 'mobility',
  playtest: true,
  color: '#74c8da',
  columns: 4,
  pointsPerRow: 2,
  ability: {
    name: 'Wraith Walk',
    castTime: 'Instant',
    range: 'Self',
    cooldown: '20 sec cooldown',
    description: 'Become a wraith for 3 sec, moving 60% faster and passing through enemies.',
  },
  talents: [
    // Row 1
    {
      id: 'swift-spirit',
      name: 'Swift Spirit',
      row: 0,
      col: 0,
      maxRank: 3,
      description: 'Wraith Walk grants {10/20/30}% more movement speed.',
    },
    {
      id: 'long-haunt',
      name: 'Long Haunt',
      row: 0,
      col: 2,
      maxRank: 2,
      description: 'Wraith Walk lasts {1/2} sec longer.',
    },

    // Row 2
    {
      id: 'chilling-passage',
      name: 'Chilling Passage',
      row: 1,
      col: 1,
      maxRank: 1,
      description: 'Enemies you pass through are slowed by 40% for 2 sec.',
    },
    {
      id: 'restless',
      name: 'Restless',
      row: 1,
      col: 3,
      maxRank: 2,
      description: "Reduces Wraith Walk's cooldown by {3/6} sec.",
    },

    // Row 3
    {
      id: 'spectral-ward',
      name: 'Spectral Ward',
      row: 2,
      col: 2,
      maxRank: 1,
      description: 'You take 15% less damage during Wraith Walk.',
    },
  ],
}
