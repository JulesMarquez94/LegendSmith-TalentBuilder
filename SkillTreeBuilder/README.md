# LegendSmith Talent Builder

A WoW Classic–style talent builder for testing LegendSmith's skill trees. You hold an artifact (one of
nine weapons: two tanks, two healers, two melee and three ranged damage dealers), level up from 1 to 60,
fill eight slots, and each slotted ability brings its own talent tree. Trinkets set your stats, every ability shows its live numbers, and a **Test arena** lets
you play the build against dummies or a boss. The **Interface** tab is a clickable prototype of the game's own screens.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173. The page remembers your build and gear in this browser.

## Share a build

The page's address always holds your build: artifact, level, abilities, talents and gear, packed
after `#b=` (`src/share.ts`). Click **Copy build link** in the top bar (or copy the address) and send
it: whoever opens it gets the same build, and it replaces the one saved in their browser. Anything in
a link that no longer fits the trees (a renamed talent, a moved one) is dropped, as for a saved build.

## Publish it on GitHub Pages

`.github/workflows/talent-builder-pages.yml` tests and builds the builder, then deploys it to GitHub
Pages whenever `main` changes it or its art. The site is at `https://<user>.github.io/<repo>/`.

Once, in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. To deploy without
a push, run the workflow from the **Actions** tab. On a free GitHub plan, Pages only works for public
repositories.

## Slots

| Slot | Holds | Keyboard | Opens at |
| --- | --- | --- | --- |
| 1 | The artifact, with its own tree (its main attack) | Left click | Level 1 |
| 2–4 | Role abilities: heals for a healer, damage for a damage dealer, tank abilities for a tank | Right click, Q, E | Levels 2–4 |
| 5 | A mobility ability, shared by every role | Shift | Level 5 |
| 6 | An ultimate (big cooldown). Fervor fits every role | F | Level 6 |
| 7 | A group buff for your role: passive, for you and your group | Passive | Level 7 |
| 8 | The **character skill tree**, always there whatever you hold, on its own tab. Empty for now | — | Level 8 |

You **start at level 1** with only slot 1, the artifact's main attack on the left mouse button. Each
level up to 8 opens the next slot, and every level after that gives one talent point: none up to level
8, 52 at level 60 (`src/talents/levels.ts`). Set the level in the top bar. It can't go below what your
build needs (every filled slot open, a point for every rank): empty slots or reset talents to go lower.
Closed slots show the level that opens them. Builds saved before levels load at level 60.

The build view has two tabs above the trees. **Artifact skills** is a grid of 4 across and 2 down: the
first block is an **overview** that lists slots 1–7 top to bottom with their key, ability and points
spent (click a row to change that slot), and the other seven blocks hold the slots' trees.
**Character skills** holds slot 8, a bigger tree for the character itself. It has nothing to spec yet.

Click **Change** on slot 1 to switch artifacts; the picker lists them by seat (Tank, Healer, Melee
damage, Ranged damage). Abilities that don't fit the new role come out and refund their points. Click an empty slot (or **Change**) to pick an ability. Picking one that's
already in another slot swaps the two and keeps both builds.

Abilities we haven't done a design pass on yet are tagged **WIP**: greyed out in the picker (still
selectable) and tagged in their slot. A tree that has had its pass sets `reviewed: true`. With the final
roster (6 Dec 2026: the trees with designed talents, even in part, are done; the rest are in
progress but selectable) that is: the Lifewarden Staff, the Fire Staff, the Tome of Summoning and the
Ashwood Longbow; Mend, Chain Heal, Renew and Verdant Grove; Inferno Orb, Ember Flurry and Rain of Fire;
Raise Ghoul, Overlord and Carrion Curse; Volley; Plague, Miasma and Harvest; Blood Frenzy, Teleport,
Retribution and Shared Burden.

## The artifacts

**The final roster** (6 Dec 2026: "That's all there is"): twelve artifacts, three for every seat,
and every one has a **set** of three role abilities made for it (`madeFor`), listed first in its
picker. Anything not on the list was removed: the Wings, Doom Bolt and Aimed Shot (merged into
Ruinbolt), Multi-Shot, Poison Arrow, Rain of Arrows, Festering Rot, Festering Wound, Necrotic
Explosion, Ashfall, Bone Spear, Soul Siphon, Backstab and Rupture. Ultimates, mobility, group buffs
and the tank abilities weren't on the list and stay as they were. Each artifact's `reach` (melee or
ranged) and role set its seat, and the picker groups them by it, in this order.

| Seat | Artifact | Resource | Main attack | Set | File |
| --- | --- | --- | --- | --- | --- |
| Tank | **Greatsword** (first version) | Momentum | Wide Swing | the tank abilities | `src/trees/tank/greatsword.ts` |
| Tank | **Parrying Daggers** (first version, new) | Edge | Guard Strike | the tank abilities | `src/trees/tank/parrying.ts` |
| Tank | **Sword & Shield** (first version) | Fervor | Shield Bash | the tank abilities | `src/trees/tank/shield.ts` |
| Healer | Lifewarden Staff | Mana | Radiant Bolt | Renew, Bloom, Verdant Grove (the greenery) | `src/trees/healer/staff.ts` |
| Healer | **Tome of Dawn** (first version) | Light | Dawn Bolt | Mend, Chain Heal, Healing Aura | `src/trees/healer/dawn.ts` |
| Healer | **Grovekeeper Bow** (first version, new) | Sap | Thornshot | Conduit, Grove Sprites, Healing Totem | `src/trees/healer/grovekeeper.ts` |
| Melee damage | **Spear** (first version) | Vigor | Thrust and Sweep | Heavy Strike, Cleave, Frenzy | `src/trees/spear.ts` |
| Melee damage | **Blightblade** (first version, new) | Blood | Ritual Cut | Plague, Miasma, Harvest | `src/trees/sword.ts` |
| Melee damage | Twin Daggers | Combo points | Quick Strike | Poison, Fan of Knives, Eviscerate | `src/trees/daggers.ts` |
| Ranged damage | Fire Staff | Mana | Fireball | Ember Flurry, Inferno Orb, Rain of Fire | `src/trees/fire/staff.ts` |
| Ranged damage | Tome of Summoning | Imps | Summon Imp | Raise Ghoul, Overlord, Carrion Curse | `src/trees/necro/tome.ts` |
| Ranged damage | Ashwood Longbow | Focus | Swift Arrow | Volley, Ruinbolt, Ricochet | `src/trees/bow.ts` |

A set is a label, not a lock: spells fit every weapon of their role (a damage dealer can cast Plague
with the bow, a healer Mend with the staff), and only weapon strikes need a certain weapon (`needs`,
below). Frenzy is in the spear's set, since "everybody can use Frenzy".

The **first versions** were improvised so every seat has its weapons, and are meant to be replaced by
their real designs. Each sets `firstVersion: true`, opens with a `FIRST VERSION` comment and says so in
its description, and the picker tags it. They use the tinted placeholder icons. Each is described below
with its role. The names of the three new ones (Parrying Daggers, Blightblade, Grovekeeper Bow) are
working names.

**Spells shot from a bow** (6 Dec 2026: "if we have something which is like fire orb, it becomes
like explosive shot"). A spell can set a `bowForm`: a name and a look for the arrow it becomes. On a
weapon with the `bow` trait (the Ashwood Longbow, the Grovekeeper Bow) the picker shows "Explosive Shot
(Inferno Orb)", the slot list, the tree header and the arena use the arrow's name, and the ability card
says how it looks; the numbers are the spell's. The game plays a bow draw for every spell on a bow, so
this is the name and the look for its arrow effects.

| Spell | On a bow |
| --- | --- |
| Inferno Orb, Ember Flurry, Rain of Fire | Explosive Shot, Ember Barrage, Fire Arrow Rain |
| Raise Ghoul, Overlord, Carrion Curse | Grave Arrow, Summoning Arrow, Carrion Arrow |
| Plague, Miasma, Harvest | Plague Arrow, Miasma Arrow, Reaping Shot |
| Ruinbolt, Ricochet | Ruin Shot, Ricochet Shot |
| Mend, Chain Heal, Renew, Bloom, Verdant Grove | Mending Arrow, Linking Arrow, Seed Arrow, Blossom Arrow, Grove Arrow |
| Grove Sprites, Healing Totem | Sprite Arrow, Totem Arrow |

## Rules

- **52 talent points** at level 60 (one a level from level 9) to spend anywhere, but **no more than 10 in
  any one tree** (`POINT_RULES` in `src/trees/index.ts`).
- **Ultimates** (the cooldown slot), **mobility** and **group buffs** have small trees: about 5
  talents and **exactly 9 ranks** (`SMALL_RANKS`), in the top three rows. They take **5 points at
  most** (`perSmall`).
- Every other tree's talents hold **exactly 18 ranks** in all (`TREE_RANKS`), so with 10 to spend you always
  leave 8 of them. The data test fails on a tree with more or fewer. Talents that reach
  other abilities (a whole family) or feed them (synergy) are favoured; tweaks to one ability's own
  numbers went first.
- A **choice** is two talents you can take one of, not both (`excludes`). A pair counts once toward the
  18, at the bigger of the two, and must share a row. It shows as **one split icon**, halfway between
  the two places: the left talent's icon top left, the right one's bottom right. Click it to open both
  side by side, left and right, and pick one; picking the other side later swaps them. Right-click it
  to unlearn.
- Inside a tree, a row unlocks once **2 points** (`pointsPerRow`) have been spent in the rows above it,
  in any mix: row 2 needs 2, row 3 needs 4, row 4 needs 6.
- A talent at the end of an arrow needs the talent the arrow comes from at **max rank**.
- Click to learn, right-click (or Shift-click) to unlearn. A point can't come back out while
  something below still depends on it.

## Pacing

The rules (29 Nov 2026), for every weapon and role:
- A **3-point spell** (Ruinbolt's size) takes about **6 sec of combat** to afford, untalented. A
  weapon that **regenerates on its own** takes about **7**: it keeps gaining while it moves or does
  something else (the Fire Staff).
- Talents raise generation by **50% at most**: the best build in a weapon's own tree affords that spell
  in no less than two thirds of the time (6 sec → 4, 7 → 4.7).

`src/game/sim/pacing.ts` measures it in the arena instead of on paper, so everything that feeds the
resource counts: regeneration, gains, crit procs, refunds, cheaper spells, faster casts. The weapon
starts empty at level 60 with no gear, uses its main attack, and casts a do-nothing 3-point spell
whenever it can afford it (healers: one of 130 mana on the staff, 100 light on the Tome of Dawn, 130 sap on
the Grovekeeper Bow).
**Steady** is the seconds per spell once the fight is going; **opener** the seconds from the first
cast to the first spell. `fullBuilds` lists every way to spend 10 points in a tree, and
`pacing.test.ts` holds every weapon to the 50% cap (`fastestBuilds`: every full build screened on a
short fight, the quickest measured like the base), and the Fire Staff to its 7 sec too. On 29 Nov five
weapons broke the cap (Bow 109%, Greatsword 96%, Book 86%, Spear 63%, Lifewarden Staff 61%) and I
brought them under it: their generation talents were trimmed (below).

**1 Dec 2026:** "balance so that 100% of all the resource is equal and that generation roughly the
same in terms of speed". Every damage and tank weapon's **full bar is 10 points** (20 imps, 10 combo
points, 100 focus, vigor, fervor or momentum, 1,000 mana), and every weapon now affords a 3-point spell
in **about 6 sec** untalented, 7 when it refills on its own (Fire Staff, Spear, the healers).
`pacing.test.ts` checks both. What changed: the Tome (imps never leave, 2 a summon, 2 imps to a point,
Summon Imp 1.7 sec; see the Tome below), the Twin Daggers (10 combo points, Quick Strike every 1.5 sec
for 390, was every 1 sec for 260), the Spear (vigor refills 4.3 a second, was 10; Deep Breath 1/2 →
0.4/0.8, Flowing Strikes 1/2 → 0.3/0.6), the Sword & Shield (a bash gives 5 fervor, was 10; damage 0.4
a 1% of health, was 1; Seething 0.2/0.4/0.6 → 0.08/0.16/0.24, Heavy Bash 2/4 → 1/1.5) and the
Greatsword (a swing gives 7 momentum, was 10). Spells now come at the same pace on every weapon, so the
Daggers, Spear and Sword & Shield cast them less often than before, and the Tome a little more. Where
they stand:

| Weapon | Full bar | Steady, untalented | Best build | Faster by |
| --- | --- | --- | --- | --- |
| Fire Staff (6 Dec: 2 sec Fireball) | 1,000 mana | 7.1 sec | 5.0 sec | 43% |
| Spear | 100 vigor | 7.0 sec | 4.8 sec | 45% |
| Tome of Summoning | 20 imps | 6.2 sec | 4.5 sec | 39% |
| Ashwood Longbow | 100 focus | 5.6 sec | 3.9 sec | 44% |
| Twin Daggers | 10 combo points | 5.6 sec | 4.6 sec | 22% |
| Lifewarden Staff (130 mana) | 1,000 mana | 6.8 sec | 4.9 sec | 39% |
| Tome of Dawn (100 light) | 600 light | 6.6 sec | 4.7 sec | 40% |
| Grovekeeper Bow (130 sap; 6 Dec) | 1,000 sap | 6.8 sec | 4.6 sec | 47% |
| Blightblade (6 Dec) | 100 blood | 5.6 sec | 4.5 sec | 25% |
| Sword & Shield (hit by a boss) | 100 fervor | 5.6 sec | 4.0 sec | 39% |
| Greatsword (hit by a boss) | 100 momentum | 6.0 sec | 4.1 sec | 48% |
| Parrying Daggers (hit by a boss; 6 Dec) | 100 edge | 6.4 sec | 4.6 sec | 40% |

The trims (29 Nov): Bow — Fletching 2/4 → 1/2 focus, Focused Mind 2/4 → 1/2, Double Nock 5/10 →
3/6% echo, Rapid Fire 0.25/0.5 → 0.1/0.2 sec, Barbed Arrows gives back a quarter of the arrow's focus
(was all of it). Book — Quick Summons 0.25/0.5 → 0.1/0.2 sec, Stubborn Imps 5/10 → 2/4%, Twin Summons
every sixth Summon Imp (was every third). Greatsword — Building Momentum and Gathering Storm 2/4 →
1/2, Turn Aside 5/10 → 1/2, En Garde 10/20 → 3/6% parry, Blade Dance 3/6/9 → 2/4/6% parry. Spear —
Flowing Strikes 2/4 → 1/2 vigor per enemy. Lifewarden Staff — Attunement 4/8 → 2/4, Meditation 2/4 →
1/2, Afterglow 10/20 → 5/10. The untalented pace was left alone then; the 1 Dec pass above brought it to 6 sec.

The tanks are measured against the dungeon boss swinging at them (it can't die, nobody else does
anything), since their resource comes from being hit. The Lifewarden Staff's best opener is 3 times
faster (Lightspeed and Afterglow), but it starts full, so its opener matters little.

## The healer kit

The **Lifewarden Staff** uses mana: 1,000 to start, 8 back per second, and its main attack, Radiant
Bolt, is a 1.5 sec cast that hits for 450 and restores 20 mana. Heals cost 80–200, so you weave attacks
between heals. Its tree is all about mana:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Attunement | 2 | Radiant Bolt restores 2/4 more mana |
| 1 | Meditation | 2 | 1/2 more mana per sec |
| 1 | Deep Reserves | 3 | 100/200/300 more maximum mana |
| 2 | Clear Sight | 2 | +3/6% critical chance |
| 2 | Reservoir (needs Meditation) | 2 | 5/10% of the mana you spend is stored; your next Radiant Bolt hit gives it all back, up to 30% of your maximum |
| 2 | Quickened Light | 2 | +3/6% haste |
| 3 | Radiance (needs Clear Sight) | 2 | Radiant Bolt crits restore 10/20 more mana |
| 3 | Lightspeed (needs Quickened Light) | 1 | Radiant Bolt becomes instant, with 3 charges, each back after 3 sec |
| 4 | Afterglow (needs Lightspeed) | 2 | Your instant Radiant Bolt restores 5/10 more mana |

A talent can now give a cooldown to an ability that has none (Lightspeed's charges), and the
Reservoir stat (`spentToResource`) stores a share of what you spend rather than of your overhealing.

**Mend** is the big single heal: a 2 sec cast for 130 mana that heals the lowest-health ally for 2,400.

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Greater Mend | 3 | Your direct heals heal 8/16/24% more |
| 1 | Swift Hands | 2 | Mend casts 0.25/0.5 sec faster |
| 1 | Triage | 2 | Mend heals up to 25/50% more the lower its target's health (all of it near death) |
| 2 | Echoing Mend (needs Greater Mend) | 2 | Mend also heals the next most injured ally for 20/40% as much |
| 2 | Surge of Light (needs Swift Hands) | 2 | Whenever you heal, 5/10% chance your next Mend is instant and free; at most once every 15 sec |
| 2 | Nurturing Mend | 2 | Mend heals 10/20% more on an ally with your HoT or in your healing zone |
| 3 | Mending Ward | 2 | 50/100% of Mend's overhealing becomes a 12 sec shield, up to 20% of the target's maximum health |
| 3 | Empowered Mend | 2 | Mend costs and heals 20/40% more |
| 4 | Lifeline (needs Surge of Light) | 1 | When you or an ally drops below 15% health, you cast Mend on them at once: free, instant, off the global cooldown; once every 45 sec |

New in the sim for it: a conditional bonus that grows with the target's **missing health** (`missing`),
a shield's own cap (`maxShare`, 20% of maximum health here), and a `lowHealth` event when you or an ally
drops below 15%. A **−100%** mod now always means none at all, whatever else adds to it, so a free or
instant cast stays free even when another talent raises the cost.

**Chain Heal** is a 2 sec cast for 160 mana on a 6 sec cooldown: it heals the lowest-health ally for
1,900, then jumps to the next most injured ally within 12 yd, twice, 25% less each jump (3 allies).
Like every heal and hit, each jump rolls its own crit.

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Potent Current | 3 | Your direct heals heal 8/16/24% more |
| 1 | Swift Current | 2 | Chain Heal casts 0.25/0.5 sec faster |
| 1 | Extra Link | 1 | Chain Heal jumps to 1 more ally |
| 2 | Strong Links | 3 | Chain Heal loses 5/10/15% less per jump |
| 2 | Quick Tide | 2 | Chain Heal's cooldown is 1/2 sec shorter |
| 2 | Flowing Current | 3 | Each Chain Heal heal that crits gives back 1/2/3% of your maximum mana |
| 3 | Twin Currents (needs Quick Tide) | 1 | 2 charges, but the cooldown is 2 sec longer |
| 3 | Tidal Web (needs Extra Link) | 1 | After its jumps, it keeps jumping to every ally with your HoT |
| 4 | Chain Reaction (needs Flowing Current) | 2 | A crit has a 25/50% chance to start a second chain out of that ally once the first is done; one more chain per cast at most |

**Verdant Grove** (6 Dec 2026: the healing rain "reshaped to be like more like a green": the
staff's greenery set with Renew and Bloom) is instant, 200 mana, 10 sec cooldown: for 10 sec a patch of
healing greenery around the lowest-health ally heals every ally within 12 yd of it for 220 each second.
Groves can overlap, and an ally in two is healed by both. It is Healing Rain's tree, renamed for the
greenery:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Lush Growth (was Downpour) | 3 | Your zones heal 8/16/24% more |
| 1 | Spreading Roots (was Wide Clouds) | 2 | Your zones are 2/4 yd wider |
| 1 | Deep Roots (was Lasting Storm) | 2 | Your zones last 2/4 sec longer |
| 2 | Grove-Blessed (was Rain-Soaked; needs Lush Growth) | 1 | Your direct heals on an ally in your healing zone get your zone healing bonus too |
| 2 | Wandering Grove (was Anchored Storm; needs Spreading Roots) | 1 | Verdant Grove follows the ally it was placed on |
| 2 | Burst of Growth (was Downburst) | 2 | When placed, it heals for 800/1,600 more, shared out among the injured allies inside |
| 2 | Gardener's Hands (was Storm Caller) | 2 | Each direct heal takes 0.25/0.5 sec off its cooldown |
| 3 | Overgrowth (was Overflowing Rain) | 2 | 50/100% of its overhealing becomes a 10 sec shield that stacks up to 20% of the ally's maximum health |
| 3 | Flourishing (was Swelling Rain) | 2 | Each second an ally stays in it, it heals them 2.5/5% more, up to 10 times |
| 4 | Taproot (was Siphoning Storm; needs Gardener's Hands) | 1 | Every second it takes 1 sec from one of your HoTs on an ally inside and lasts that much longer, up to twice its duration |

New in the sim for it: a zone's `opening` heal and `swell` stacks (counted per ally, per grove), a
`siphon` action, and a conditional whose % is whatever your other talents give a family
(`pctOfTags`: Grove-Blessed copies your zone healing bonus).

**Renew** is instant, 120 mana: it heals the lowest-health ally without it for 150 every 1 sec for
18 sec, for a total of 2,700.

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Verdant | 3 | Your HoTs heal 8/16/24% more |
| 1 | Lasting Renewal | 2 | Renew lasts 3/6 sec longer |
| 1 | Frugal Renewal | 2 | Renew costs 10/20% less |
| 2 | Evergreen | 1 | When Renew heals an ally at full health, it lasts 1 sec longer, up to 12 sec longer in all |
| 2 | Wandering Seed (needs Lasting Renewal) | 2 | Each Renew heal has a 3/6% chance to spread to the most injured ally within 20 yd without it; a Renew that spread doesn't spread again |
| 2 | Quickening | 2 | Renew ticks 10/20% faster |
| 3 | Renewing Burst | 2 | Renew heals 2/4 sec worth when it lands, and again when it runs out |
| 3 | Thriving | 3 | Renew heals 3/6/9% more for each of your HoTs on its target, itself included |
| 4 | Twin Renewal (needs Wandering Seed) | 1 | You can have 2 Renews on each ally |

New in the sim for it: a HoT's `copies` (how many one ally can carry) and `bookend` (seconds' worth on
landing and on running out), a `full` condition (the target was at full health), `capSec` on
extensions (a cap in seconds), and the `jump` action now also works from a HoT's tick.

Abilities never hard-code mana: they cost the artifact's **resource**, and shared talent text says
`@resource`, which shows as the held artifact's resource. Another healing weapon with its own resource
can use the same heals and trees. Shared talents give resource back as a **share of your maximum**
(Rainmaker: 0.3% per tick) or of what the cast cost, never as a flat amount of mana, so they mean the
same on any weapon. Only an artifact's own tree may talk in its own units (mana, imps, combo points).

| Slot | Choices |
| --- | --- |
| Heals (pick 3) | Renew (HoT), Bloom (pays per ally to heal everyone your HoTs and zones touch), Verdant Grove (zone; groves can overlap), Mend (direct heal), Chain Heal (jumps, 6 sec cooldown), Healing Aura (passive: heals everyone near you every second), Conduit (passive: your main attack heals), Grove Sprites (summons that heal), Healing Totem (a planted zone that pulses heals) |
| Ultimate | Miracle (instant heal on everyone), Sanctuary (big zone for 12 sec), Lifetide (strong HoT that decays) |
| Mobility | Dash (2 charges), Teleport (not while casting, unless Spellstride), Sprint |

Talents aim at **families and tags**, never at another ability: a talent may name its own ability
("Verdant Grove's crits…") or a family ("your heal-over-time effects…"), and a data test fails if one
names another ability or leans on one weapon (minions, flat resource). Every tree's "heals more" talent lifts a
whole family: Mend's and Miracle's lift direct heals, Chain Heal's chain heals, Verdant Grove's,
Healing Totem's and Sanctuary's zones, Renew's and Lifetide's HoTs. Miracle and Sanctuary also have a talent that cuts
their cooldown when you crit with their family. A talent's tooltip lists what it
reaches ("Affects: Renew, Lifetide"). The families are direct heal, HoT, zone, shield, direct damage,
DoT, minion, resource, movement, buff and aura, plus `healing` on every heal, `damage` on every hit,
`aoe` on area damage, slot kinds (`heal`, `cooldown`…) and the ability's own id.

The **Tome of Dawn** (first version) is the shield healer: where the staff heals after the damage, it
wards allies before the hit lands. Its main attack, **Dawn Bolt**, hits for 220 and puts a 350 barrier
(an absorb shield, blue like every shield) on the lowest-health ally for 8 sec; another bolt on the same
ally adds to it. **Light** is its resource: 600, starting full and refilling 15 a second on its own, so
you attack to ward, not to refill. The shared heals cost light unchanged (Mend: 100). Its tree makes
shields bigger and longer, wards more allies per bolt, shields allies when direct heals crit
(Afterglow) and casts direct heals faster. Shields are capped at half the ally's health, and what they
soak counts as healing on the meter.

The **Grovekeeper Bow** (first version, 6 Dec 2026; "a healing type of archer that uses magic and
a bow ... some rangery, grove keeper") is the healer with a bow. **Thornshot**, its main attack, is a
1.5 sec cast that hits for 70 and gives 20 **sap**: 1,000, full at the start, 8 a second back on its
own, like the staff's mana. It's a bow (`traits: ['bow']`), so every heal it casts is shot as its arrow
(Mending Arrow, Grove Arrow…). Its tree: more sap from shots and over time, crit, faster shots, heals
that heal more, a thorn bleed on its target, Steady Draw (slower, stronger shots) and Heartwood, the
keystone (every hit gives more sap a second for 10 sec, up to 5 times). Its set:
- **Conduit** (it was already in the builder): passive, whenever your main attack hits, the lowest-health
  ally is healed as well. "whenever it deals damage with ... the main ability, the weapon ability,
  which could be Tome or the staff", so it works on every healer's main attack. Its Siphon (mana back)
  became **Mercy Current** (15/30% more on allies below 50%): a shared ability's talents give no resource.
- **Grove Sprites** (new): a 1.5 sec cast for 80 that calls a little green sprite for 15 sec, "little green
  helpers that spam healings on your ally, like a weak version of Mend". It hovers by you and heals the
  lowest-health ally within 40 yd for 21 every 1.5 sec; up to 3 at once, another replaces the oldest. A
  sprite is a summon with `healer: true`: it heals instead of fighting, and its heals count as **direct
  heals**, so "your direct heals heal more" reaches them. Its tree: stronger, longer-lived, faster and
  more sprites, more on allies below half health or with your HoTs, overhealing into shields, and Fey
  Court, the apex (every sprite heal keeps all your sprites longer).
- **Healing Totem** (new): instant, 150, 25 sec cooldown. "You put the totem for a few seconds, it pulls
  some healing on all your allies": a zone at your feet for 8 sec that heals every ally within 20 yd for
  22 every second. Its tree: zones heal more, a wider and longer totem, a heal when planted, damage
  reduction for allies around it (Warding Totem: the zone's `damageReduction`), a shorter cooldown, heals
  that grow while an ally stays, a pulse for every direct heal you cast (Totemic Bond), 2 charges, and
  Ancestral Surge, the apex (as it falls it pulses 3 times at once).

**Healing Aura** (new, in the Tome of Dawn's set with Mend and Chain Heal; "some passive healing that
happen all the time") costs nothing and needs no press: every second it heals every ally within 12 yd of
you, you included, for 6 (a passive on the `second` event). Its tree grows it (more, wider, more on the
injured, more on allies in your zones), turns its overhealing into shields (Warm Light), makes your direct
heals heal more (Kindled Faith), heals once more at once for every direct heal you pay for (Answering
Light), and Dawnward, the apex (its crits shield the ally too).

## The damage weapons

The **Tome of Summoning** has imps for a resource, up to 20. Its main attack, **Summon Imp**, is a 1.7 sec
cast that summons **two**, and imps **never leave on their own** (1 Dec 2026). Every imp attacks
your target on its own (30 every 3 sec), and its spells are paid for by **sacrificing imps**, oldest
first. Imps count in twos (`unit: 2`): 20 imps are the same 10 points as any other weapon's full bar, and
a 3-point spell sacrifices 6. Everything that counts minions counts imps by the point too: Minion power,
Lord of the Legion, and fallen minions for the Overlord (every second imp that goes). Minion power raises
all your damage for each minion you command, so it stays small: twelve epic items reach 5% at most.

The book's own tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Infernal Pact | 2 | Your imps' firebolts deal 10/20% more damage (was Lasting Pact: imps stay longer) |
| 1 | Infernal Haste | 2 | +3/6% haste |
| 1 | Quick Summons | 2 | Summon Imp casts 0.1/0.2 sec faster |
| 2 | Bloodbound (needs Infernal Pact) | 2 | Each imp you sacrifice hurls a last firebolt at your target for 10/20 (was: add 1 sec to every imp) |
| 2 | Frenzied Imps | 2 | Your minions attack 10/20% faster |
| 2 | Quick Invocation (needs Quick Summons) | 2 | Every second you move gives a stack: your next summon spell casts 4/8% faster per stack, instantly at 100% |
| 3 | Spawning (needs Frenzied Imps) | 2 | Imp attacks have a 2/4% chance to summon 2 more imps, at most once every 15 sec |
| 3 | Stubborn Imps | 2 | Each sacrificed imp has a 2/4% chance to survive, and isn't spent |
| 4 | Dark Bargain (needs Stubborn Imps) | 1 | Every sacrificed imp gives, at random, +0.5% haste, +0.5% crit, +1% echo or +0.25% minion power for 10 sec (half the old amounts: twice as many imps go); it stacks, but new stacks don't refresh it |
| 4 | Twin Summons (needs Quick Invocation) | 1 | Every sixth Summon Imp summons 4 imps |

The new mechanics behind it:
- `sacrifice` and `moving` events: one per sacrificed imp, and one per second spent moving.
- `cooldown` on a proc: Spawning can't go off again for 15 sec.
- A `spareChance` stat.
- The `oneOf` and `extendImps` actions.
- `keepsTimer` on a buff: a new stack doesn't refresh it.

"Summon spells" are abilities tagged `summon`: Summon Imp and Raise Ghoul.

| Slot | Choices |
| --- | --- |
| Damage (pick 3) | The twelve-artifact roster's damage spells and strikes: Raise Ghoul, Overlord, Carrion Curse (the book's set); Ember Flurry, Inferno Orb, Rain of Fire (the Fire Staff's); Volley, Ruinbolt, Ricochet (the bow's); Plague, Miasma, Harvest (the Blightblade's); Heavy Strike, Cleave, Frenzy (the spear's); Poison, Fan of Knives, Eviscerate (the daggers'). Strikes need a melee weapon; Poison a melee weapon or a bow |
| Ultimate | Fervor (you and your group gain 30% haste for 20 sec), Blood Frenzy (+20% haste for you for 30 sec, 3 min cooldown) |

The **Fire Staff** (29 Nov 2026, talents ready to test) is the ranged caster on mana, and the
first weapon whose resource **regenerates only in combat** (`regenInCombat`). Mana **starts empty**
(1,000 at most) and comes back 30 a second from the first hit you or your group deal or take until
5 sec after the last; out of combat it stops and stays where it is (no drain). Its main attack,
**Fireball**, is a 2 sec cast for 69 that restores 35 mana, and the regeneration is 27 a second (6 Dec 2026,
Fireball a 2 sec cast, its mana a bigger share; it was a 1.5 sec cast for 52 that restored 20, with 30 a
second; the hit grew with the cast, so the staff deals as much a second). A point is 100 mana (`unit: 100`), so a
3-point spell costs 300: about 7 sec of combat untalented (see **Pacing**). The arena's mana bar says "(out of combat)" while it can't regenerate.
Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Kindling | 2 | +3/6% critical chance |
| 1 | Smoulder | 2 | 2/4 more mana per sec in combat |
| 1 | Searing Heat | 3 | Your direct damage deals 4/8/12% more |
| 2 | Fire Sight (needs Kindling) | 2 | Your direct damage has +4/8% critical chance |
| 2 | Banked Embers (needs Smoulder) | 2 | For the first 6 sec of each fight, 8/15 more mana per sec |
| 2 | Cinders (needs Searing Heat) | 2 | A Fireball crit burns its target for 20/40% of the hit over 4 sec |
| 3 | Flame Cadence (needs Fire Sight) | 1 | Every third Fireball is instant and certain to crit |
| 3 | Ember Siphon | 2 | Every crit of your damage gives back 8/15 mana, at most once a second |
| 3 | Flashpoint (needs Cinders) | 1 | +30% critical damage: crits land for 180% instead of 150% |
| 4 | Bellows (needs Ember Siphon) | 1 | Keystone: every Fireball hit adds 2 mana per sec for 10 sec, up to 5 stacks (10 more per sec) |

New in the sim for it: `regenInCombat` on an artifact (the arena tracks combat: any hit dealt or
taken, by you or the bots, keeps you in it for 5 sec), an `engage` event when a fight starts (Banked
Embers), and `startCount` on a proc that counts with `every`, so Flame Cadence's buff comes with the
2nd Fireball and lands on the 3rd, 6th, 9th.

**Inferno Orb** (an original design, made for the Fire Staff; it needs a staff) is the big hit: a 4 sec cast
for 300 mana (3 points) that hits for 1,300. Built in, **Overheat**: every 16 critical strikes of your
direct damage, from any ability, give a stack (1 held, more with Deep Overheat) that makes your next Inferno Orb instant; each
instant cast uses one stack. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | White Heat | 3 | Inferno Orb's crits deal 15/30/45% more damage |
| 1 | Lean Burn | 2 | Inferno Orb costs 15/30% less |
| 1 | Slow Burn | 2 | Inferno Orb takes 0.5/1 sec longer to cast and deals 15/30% more damage |
| 2 | Afterburn (needs White Heat) | 2 | Its target burns for 15/30% of the hit over 6 sec |
| 2 | Quick Ignition | 2 | Overheat needs 1/2 fewer crits per stack (15 or 14) |
| 2 | Searing Burst | 3 | 10/20/30% of each hit splashes onto every other enemy within 8 yd |
| 3 | Deep Overheat (needs Quick Ignition) | 2 | Overheat holds 1/2 more stacks (2 or 3; 1 by default) |
| 4 | Certain Ruin (needs Afterburn) | 1 | Apex: Inferno Orb always crits, and your critical chance raises its damage by as much instead |
| 4 | Pyre Rush (needs Slow Burn) | 1 | Apex: a Inferno Orb cast in full (not made instant) gives you 40% haste for 8 sec |

Afterburn replaced Fuel the Pyre, a refund, since no talent of a spell gives
resource back. New in the sim for it:
`critCharge` on an ability (crits counted per ability; talents change `chargeCrits` and `chargeMax`),
`consumesOne` on a buff (a cast uses one stack, not all), and a `fullCast` condition (Pyre Rush). The
Certain Ruin bonus counts the critical chance on your sheet, not Fire Sight's bonus on direct damage.

**Ember Flurry** (an original design; the game's "Fire Beam", renamed) is the builder's first **channel**: a
small fireball at the enemy nearest your crosshair every 0.25 sec, 240 each, for 500 mana (5 points) as it starts and
every 2 sec after (6 Dec 2026: "it takes the cost once at the start of the cast and then every 2 seconds";
it was 2.5 points every second, 3 then 1 before). A channel has **no set length**: it drains your resource as it
runs, every second unless it says otherwise, until you run out or stop it (press it again, move, or use another ability once the
global cooldown allows), and haste makes its ticks come faster. The arena's cast bar drains with your
mana while it runs. **A channel keeps its target**: a single-target one stays on the enemy it
began on and changes only when that enemy dies (or leaves its range), whatever the crosshair does; an
area channel is placed on the spot where its target stood when it began and stays there, following
nobody (its lingering falls and talents' extra hits land there too). Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Lean Stream | 2 | It takes its mana every 2.25/2.5 sec instead of every 2 (6 Dec 2026; was 10/20% cheaper) |
| 1 | Searing Embers | 3 | Its fireballs deal 5/10/15% more damage |
| 1 | Quick Flurry | 2 | Its fireballs come 8/16% faster |
| 2 | Hot Embers (needs Lean Stream) | 2 | Its fireballs have +4/8% critical chance |
| 2 | Blazing Core (needs Searing Embers) | 2 | Its crits deal 20/40% more damage |
| 2 | Scattering Sparks | 3 | 10/20/30% of each hit splashes onto every other enemy within 8 yd |
| 3 | Smouldering Wake (needs Hot Embers) | 2 | A fireball leaves a burn, 15/30 a sec for 4 sec, each on its own timer; at most one burn a second (30 Nov) |
| 4 | Rising Inferno (needs Blazing Core) | 1 | Apex: every fireball makes the next ones deal 3% more, up to 15 times (45%); lost when you stop |
| 4 | Meteor Fall (needs Scattering Sparks) | 1 | Apex: each fireball has a 5% chance to call a fire meteor down: 600 to its target and every enemy within 4 yd |

New in the
sim for it: `channel` on an ability (seconds between ticks; its `cost` is per second), `channelRate`
(% faster ticks) and `untilChannelEnds` on a buff.

**Rain of Fire** (an original design) is the area channel: fire falls on the enemy nearest your crosshair and
every enemy within 7.8 yd of it once a second, 300 each, for 400 mana (4 points) as it starts and every 2 sec
after, whatever the falls (6 Dec 2026; it paid 2 points with every fall, `channelPay: 'tick'`, so a faster rain
spent faster). Its area is a quarter
smaller than the game's first version (10.4); Wide Storm gives it back. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Wildfire | 3 | Your area damage deals 5/10/15% more |
| 1 | Lean Clouds | 2 | It takes its mana every 2.25/2.5 sec instead of every 2 (6 Dec 2026; was 10/20% cheaper) |
| 1 | Quickfall | 2 | It falls every 0.9/0.8 sec instead of every 1 sec (it paid with every fall before 6 Dec) |
| 2 | Blistering Heat (needs Wildfire) | 3 | +4/8/12% critical chance |
| 2 | Searing Finish (needs Lean Clouds) | 2 | It deals 10/20% more to enemies below 50% health |
| 2 | Wide Storm | 2 | Its area is 1.3/2.6 yd wider (10.4 at most) |
| 3 | Fire Within (needs Blistering Heat) | 2 | Its crits deal 20/40% more damage |
| 4 | Inferno Crown (needs Fire Within) | 1 | Apex: every 5th fall brings down a great fireball, 3 falls' worth (600) to every enemy in its area |
| 4 | Lingering Blaze (needs Wide Storm) | 1 | Apex: it keeps falling 3 sec after you stop, for free, but then has a 3 sec cooldown |



Inferno Orb, Ember Flurry and Rain of Fire are made for the staff but need no weapon ("selectable on all
characters"): any damage weapon can cast them.

**Channel costs** (29 Nov: "mana generation is too strong and the channels do not consume enough resource, scale it
thinking of imps"): a channel spends points the way the book spends imps, so a full bar (10 points) lasts a burst, not a
stance: Ember Flurry 2.5 points a second (about 4.5 sec from full; 3 until the "a bit cheaper" on 30 Nov), Rain of Fire 2
points a fall (about 6). Their hits grew to match (240 a fireball, 300 a fall). And no talent of a spell gives resource back (Fuel the Pyre, Spark Return, Fuel Line and
Ash Cloud became Afterburn, Hot Embers, Smouldering Wake and Searing Finish): only a weapon's own tree may.
New in the sim for it: `channelPay`, `linger` (seconds a channel keeps ticking for free after it ends),
a channel's cooldown starting when it ends, and a `tick` event for every channel tick (Inferno Crown).

**6 Dec 2026:** Ember Flurry and Rain of Fire "consume every 2 seconds": `channelPayEvery` takes the cost as the
channel starts and then every so many seconds, whatever its ticks, and their cost talents (Lean Stream, Lean Clouds) stretch
that time (`payEvery`, 2 to 2.25 to 2.5 sec) instead of cutting the cost, "so it scales better with the cost". They spend
as much a second as before: Ember Flurry 5 points every 2 sec, Rain of Fire 4.

The **Twin Daggers** build combo points (up to 10) with Quick Strike, every 1.5 sec: hold the key to keep
striking. **Combo points pay in steps**: an ability that costs 2 spends 4, 6, 8 or 10 if you have them, and
every step makes it stronger (two steps hit twice as hard: every strike of Eviscerate). The action bar shows how many steps the next press takes (×3). The daggers'
own tree is about that: more combo points to hold (Bandolier), more from each step (Compounding), and
procs on spending 2 or 3 steps at once (Adrenaline, Sleight of Hand, Restless Hands, Encore).

The **Spear** (first version) is melee with reach. Its main attack, **Thrust and Sweep**, alternates (like
Plague) a thrust that hits one enemy for 320 from 8 yd and a sweep that hits it and every enemy within
6 yd of it for 160. **Vigor** starts full at 100, refills 4.3 a second and counts in tens like focus, so
Harvest costs 50 vigor. It's a large melee weapon (`traits: ['large', 'melee']`), so it casts every spell
and makes the melee strikes. Its tree: reach, vigor, thrust crits and a bleed (Impale), a wider sweep that
gives vigor per enemy, and Rhythm (a sweep makes the next thrust hit harder).

**Spells fit every weapon of their role.** Plague, Harvest, Raise Ghoul or Ruinbolt can be cast with
the book, the daggers or the bow, and cost whatever the weapon holds (Ruinbolt: 6 imps, 30 focus, or
steps of 3 combo points). The only exceptions are **weapon strikes**, whose animation needs a certain
weapon: an ability can set `needs` (one trait, or a list of which any one will do) and an artifact lists
what it is in `traits`. Heavy Strike, Cleave, Fan of Knives and Eviscerate need a **melee** weapon ("melee only"): the Spear, the Blightblade, the Twin Daggers and every tank weapon. Poison needs a melee
weapon **or a bow**. The picker shows the ones your weapon can't make at the bottom, dimmed, with what
they need ("Needs a melee weapon or a bow"). Talents aim only at their own ability or at families:
damage over time, direct damage, area damage, zones, finishers.

**The spear's set** (6 Dec 2026):
- **Heavy Strike**: "melee only, strong instant". 3 points, 6 yd, 150 to the enemy nearest your crosshair.
  Its tree: direct damage, crit, a cheaper strike, a bleed, a stronger next main attack (Follow-Through),
  haste after it, crit damage, Executioner (50% more below 35%) and Earthshaker, the apex (it hits around
  its target too).
- **Cleave**: "a frontal cone, melee only". 2 points, 48 to its target and every enemy within 5 yd of it
  (the builder's arena has no facing, so the cone is a circle around the target). Its tree: wider, area
  damage, crit, more on a lone enemy, bleeds, haste per enemy hit, a free second cleave, crit damage and
  Deep Gashes, the apex (stronger bleeds).
- **Frenzy**: "everybody can use Frenzy ... a very short cooldown ... a momentary haste bonus". Free, off
  the global cooldown, 12 sec cooldown: +25% haste for 5 sec. Its tree: more haste, longer, sooner, longer
  for every ability you pay for while it's up (Feeding Frenzy), crit after it, 2 charges, a stacking haste
  buff, faster DoT ticks, haste for the group (Shared Frenzy) and a stronger main attack after it.

**The daggers' set** (6 Dec 2026):
- **Poison**: passive. "Whenever you do weapon attack or auto attacks ... it would add a damage over time
  ... it works with ... the bow ... It doesn't work with cast attack." Every hit of a weapon attack (a
  melee or bow main attack, and the melee strikes; tagged `weapon` and direct damage) poisons its target:
  3 a second for 8 sec, stacking up to 5 times, every hit refreshing them. Spells never poison. Its tree:
  stronger, longer, more stacks, Envenom (weapon attacks hit harder per stack), 2 stacks at a time, faster
  ticks, crit, Spreading Venom (a tick may spread it to a neighbour) and Toxic Burst, the apex (a weapon
  crit may add another stack).
- **Fan of Knives**: "a spin attack that essentially deals your artifact weapon attack damage around ...
  if you had poison, it will also deal the poison". 2 points: 61 (Quick Strike's hit) to every enemy
  within 8 yd of you, each hit a weapon attack, so Poison rides it.
- **Eviscerate**: "a spender ... a multiple weapon attack". 2 points: three weapon strikes of 34 at the
  enemy nearest your crosshair, every strike growing with the steps you pay. Fourth Cut, its apex, adds a
  fourth.

The **Blightblade** (first version, 6 Dec 2026; "the one-handed sword ... cultist oriented") is the
cult's sword. **Ritual Cut**, its main attack, every 1.5 sec, hits for 58 and draws 10 **blood** (starts
empty, holds 100, counts in tens), so it paces like the daggers. Its set is the cult's sicknesses:
Plague, Miasma and Harvest. Its tree: direct damage, blood, haste and crit, Festering Cuts (Ritual Cut
makes your DoTs on its target last longer), Sanguine Pact (DoT crits give blood), Ritual Wound (more per
DoT on the target), Wide Rite (it cuts around its target) and Blood Rite, the keystone (every 4th cut
deals much more).

**Harvest** (made for the book) is instant and costs 5. Every enemy with your damage-over-time effects
takes 550 for each one on it. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Bountiful Harvest | 3 | 5/10/15% more damage for each of your DoTs on the target |
| 1 | Keen Scythe | 3 | 10/20/30% more damage |
| 1 | Reaper's Due | 1 | Costs 20% less |
| 2 | Chaff (needs Bountiful Harvest) | 2 | Each hit splashes 10/20% of its damage onto every other enemy within 8 yd |
| 2 | Ripening (needs Keen Scythe) | 1 | Potency also raises its damage, by the same % |
| 2 | Reaping | 2 | Each tick of your DoTs adds 0.5/1% to the next Harvest, up to 100 stacks; Harvest uses them up |
| 3 | Lone Reaper (needs Chaff) | 2 | When it hits only one enemy: 20/40% more damage and 50/100% more splash |
| 3 | Windfall (needs Reaper's Due) | 3 | Each tick of your DoTs has a 2/4/6% chance to make the next Harvest free, at most once every 20 sec |
| 4 | Endless Harvest (needs Reaping) | 1 | Harvest becomes a passive that goes off on its own every 10 sec, for free |

The new mechanics behind it:
- `splash` and `soloSplash` on an effect.
- A `single` condition: the cast hit only one enemy.
- `pctOf` on a mod: a % equal to one of your stats.
- `autocast` on an ability: passive, going off on its own every N sec. It uses up the buffs a cast would.

**Miasma** (made for the book) costs 5 and has a 30 sec cooldown. It fills an 8 yd area around the enemy
under your crosshair for 3 sec, and every second every enemy inside gets a stack of **Pox**: 15 damage
per stack every second for 18 sec, each stack on its own timer. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Restless Fog | 2 | Each tick of your DoTs has a 6% chance to take 0.3/0.6 sec off Miasma's cooldown |
| 1 | Lingering Pox | 3 | Each stack lasts 3/6/9 sec longer |
| 1 | Clinging Cloud | 2 | The area is 2/4 yd wider and follows the enemy it was placed on |
| 2 | Virulent Pox | 3 | Pox deals 10/20/30% more |
| 2 | Concentrated Pox (needs Lingering Pox) | 2 | Pox deals 15/30% more while it's on only one enemy |
| 2 | Noxious Burst (needs Clinging Cloud) | 2 | Miasma deals 200/400 to every enemy in its area when placed |
| 3 | Thickening Fog | 1 | Miasma lasts 1 sec longer |
| 3 | Choking Burst (needs Noxious Burst) | 2 | Miasma's direct damage deals 4/8% more per stack of Pox on the enemy |
| 4 | Emanation, **or** | 1 | Miasma becomes a passive: every 10 sec, every enemy within 8 yd of you gets a stack of Pox, for free |
| 4 | Quickening Pulse | 1 | Miasma gives Pox twice as often (every 0.5 sec) |

Emanation and Quickening Pulse are a choice: you can take one, not both. Emanation uses `autocast`
with an `auto` effect: an effect that fires only when the ability goes off on its own, instead of its
others. Concentrated Pox uses an `alone` condition: only one enemy has the matching DoT.

An ability can also be **made for** a weapon (`madeFor`: Harvest for the book). That's a label: the
picker shows it and lists the ones made for your weapon first. The Plague tree keeps its layout from
the deck, with its X values filled in, and uses the tinted placeholder icons like every other tree.

**Ruinbolt** (6 Dec 2026: "Aim shot and doombolt are gonna be combined into one spell, which needs
to have a different name"; made for the bow, Ruin Shot on one) is the big single-target spell: a 2.5 sec
cast (Aimed Shot's careful aim) on a 15 sec cooldown that **spends all your resource** (Doom Bolt's): its
cost (3) is the minimum, and it grows with everything past it. Spending twice the cost is twice the
damage, so 313 becomes about 1,040 with any full bar. Any ability can do this with `spendsAll`, and the
action bar shows how big the next one would be (×3.3). Its tree:

- **Hunger** makes what it spends past its cost count for more (`surplus`, +20/40/60%).
- **Sharpshooter** and **Lethal Aim** (Aimed Shot's): more crit chance and crit damage.
- **Gathering Dark**: each time you gain resource, a chance to take 1 sec off its cooldown. A `gain`
  event fires on every gain, and once per 10% of your maximum you regenerate.
- **Devour** absorbs your DoTs on its target, each worth more damage the longer it had left, and **Final
  Word** adds damage per DoT on the target (it counts them before Devour eats them).
- **Trick Shot** hits around its target; **Deep Wound** leaves a bleed and **Exposed** makes your direct
  damage hit wounded enemies harder.
- **Cataclysm** blasts around the target when it spends 3 times its cost or more.

**Ricochet** (new, 6 Dec 2026; made for the bow, Ricochet Shot on one; "a single target spell that
bounces to three more targets ... a physical DPS Chain Heal ... It does count as a single target spell")
costs 2 points, a 1.5 sec cast on a 6 sec cooldown: 90 to the enemy nearest your crosshair, then it
bounces to the nearest enemy within 10 yd it hasn't hit, 3 times, 15% weaker each bounce. It is a
single-target spell (Volley takes it). Bounces are the damage effect's `bounces` and `falloff`; each one
is tagged `bounce`. Its tree: less lost per bounce, an extra bounce, faster casts, crit and crit damage,
a shorter cooldown and 2 charges, bleeds, a free second shot, and Rebound Rhythm, the apex (every bounce
takes 0.5 sec off its cooldown).

**Volley** (made for the bow, any damage weapon can cast it; redesigned on 29 Nov) is free, off the global
cooldown, on an 8 sec cooldown: your next **single-target ranged spell** (its damage lands on the enemy nearest your
crosshair alone, from farther than melee: any ability reaching more than 8 yd is `ranged`; the main attack counts) also hits the **2 enemies nearest its target** (within 8 yd of it), but **costs twice as
much**. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Light Quiver | 2 | The cost increase is 30/60% smaller (70% or 40% more) |
| 1 | Spread Shot | 3 | 1/2/3 more targets |
| 1 | Quick Draw | 2 | Cooldown 1/2 sec shorter |
| 2 | Ready, Aim (needs Light Quiver) | 2 | The changed spell casts 15/30% faster |
| 2 | Heavy Volley (needs Spread Shot) | 3 | The changed spell deals 5/10/15% more, to every enemy it hits |
| 2 | Lasting Volley (needs Quick Draw) | 2 | It waits 5/10 sec longer for your next spell |
| 3 | Swift Volley (needs Ready, Aim) | 2 | Using it gives +10/20% haste for 4 sec |
| 3 | Twin Volley (needs Lasting Volley) | 1 | 2 charges |
| 4 | Rapid Nock (needs Twin Volley) | 1 | Apex: when your main attack spends it, 7 sec come off its cooldown (8: 1 left) |

New in the sim for it: a `single-target`
tag on single-target spells and their hits, `targets` on a single-target hit (the nearest enemies within 8 yd of the
target), and a `consumed` condition (the cast used up this buff). A channel doesn't use it up as it starts: its ticks get it
while it lasts. The old Volley (a 10 sec splash) is gone; the `splash` stat stays for gear.

**Blood Frenzy** is the damage dealer's ultimate: instant, free, a 3 min cooldown, and +20% haste for
you for 30 sec (`src/trees/blood.ts`). Its tree: Bloodlust (+5/10% more haste), Lingering Rage (+5/10
sec), Quickened Pulse (cooldown 30/60 sec shorter), Twin Frenzy (2 charges at half the duration, needs
Lingering Rage) and Endless Frenzy (every ability you use while it's up adds 0.2/0.4 sec).

**Carrion Curse** (made for the book): instant, costs 4 points (8 imps), and curses the target with 20 stacks for
30 sec. Each hit from one of your minions (imps, ghouls) takes a stack and deals 90 damage to it.
Minion hits are **minion damage**, not direct damage. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Deep Curse | 2 | 3/6 more stacks |
| 1 | Feast | 3 | Each stack deals 10/20/30% more |
| 1 | Bloodied | 2 | Cursed enemies take 5/10% more damage from your minions |
| 2 | Gorging Hex (needs Deep Curse) | 1 | Your direct damage puts a stack back, never past what the curse started with |
| 2 | Carrion Spray (needs Feast) | 2 | Each stack splashes 15/30% of its damage onto every other enemy within 8 yd |
| 2 | Frenzied Feeding (needs Bloodied) | 2 | Each stack makes your minions attack 3/6% faster for 4 sec, up to 5 times |
| 3 | Swarming Brood | 2 | Each stack adds 0.05/0.1 sec to every minion you command |
| 3 | Carrion Feast (needs Frenzied Feeding) | 2 | Each stack gives +0.2/0.4% minion power for 10 sec, up to 20 times |
| 4 | Undying Hex (needs Gorging Hex) | 2 | Each stack has a 10/20% chance to burst without being taken |

The mechanics behind it: a `curseStack` action (Gorging Hex), `extendMinions` (imps and summons), a
curse's own `splash` (its splash hits drop the `debuff` tag, so talents fed by stacks taken don't fire
on them) and `keepChance` (Undying Hex).

**Overlord** (made for the book): instant, costs 4 points (8 imps), 30 sec cooldown. It summons an Overlord for
30 sec, only one at a time (another one replaces it). Every 2 sec it casts **Shadow Bolt Volley** at
your target, hitting it and every enemy within 6 yd for 150, and while it's up your other minions deal
20% more damage. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Overwhelming Power | 3 | The Overlord deals 10/20/30% more (its meteor too) |
| 1 | Commanding Presence | 2 | While it's up, your other minions attack 5/10% faster |
| 1 | Long Reign | 3 | It lasts 4/8/12 sec longer |
| 2 | Lord of the Legion (needs Overwhelming Power) | 2 | It deals 1/2% more for each minion you command |
| 2 | Dark Sustenance (needs Commanding Presence) | 2 | Each of its attacks adds 0.05/0.1 sec to your other minions |
| 2 | Undying Master (needs Long Reign) | 2 | Each minion that dies or runs out adds 1/2 sec to it, with no cap |
| 3 | Dark Patron | 1 | It benefits from your ultimate: your ultimate's haste speeds it up, even if it came first |
| 3 | Impending Doom (needs Undying Master) | 2 | Each minion that falls gives a stack; at 5, a meteor hits every enemy within 5 yd of your target for 500/1000 |
| 4 | Twin Overlords, **or** | 1 | You can have 2 Overlords at once |
| 4 | Final Command | 1 | When it leaves (a new one replacing it counts), your minions attack 20% faster for 10 sec |

The Overlord is a summon with new numbers on its effect: `radius` (its volley), `empower` and `hasten`
(for your other minions while it's up), `feed`, `meteor`, `sustain` and `patron`. A minion falling (an
imp running out or spent, a summon leaving) feeds it and counts toward Impending Doom, shown as a buff.
Summons now follow attack-speed buffs that start after they arrive (Final Command, Frenzied Feeding).

**Raise Ghoul** (any damage weapon, made for the book): a 2 sec cast that costs 3 points (6 imps) and raises a
ghoul for 24 sec, clawing your target for 150 every 2 sec, up to 3 at once (another replaces the
oldest). Ghouls are **summons**: minions of their own that fight in melee around your target and then
fall, unlike the book's imps, which are its resource. They count for Minion power. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Grave Patience | 2 | Your ghouls last 4/8 sec longer |
| 1 | Unholy Might | 3 | Your minions deal 6/12/18% more damage |
| 1 | Quick Rites | 2 | Raise Ghoul casts 0.25/0.5 sec faster |
| 2 | Horde (needs Grave Patience) | 2 | 1/2 more ghouls at once |
| 2 | Frenzied Claws (needs Unholy Might) | 2 | Your ghouls attack 0.25/0.5 sec sooner (every 1.75/1.5 sec) |
| 2 | Undying Hunger | 2 | Whenever you crit, your ghouls last 0.25/0.5 sec longer, at most once a second |
| 3 | Corpse Explosion (needs Horde) | 2 | A ghoul that dies or expires explodes for 150/300 on every enemy within 6 yd of its target |
| 3 | Mounting Fury (needs Frenzied Claws) | 2 | Each attack a ghoul makes gives it 2/4% more damage, up to 10 times |
| 4 | Volatile Remains (needs Corpse Explosion) | 1 | The explosion deals 60 more for each second the ghoul had left, shared out among the enemies it hits |

Ghouls only fall early when a newer one replaces the oldest, so that's when Volatile Remains pays. The mechanics behind it: a summon's `explode`, `explodeLeft` and
`fury` (scaled like other damage: Power and "more minion damage" raise the explosion), and an
`extendSummons` action (Undying Hunger).

The **Ashwood Longbow** shoots from 40 yd. Focus starts empty, up to 100, and only shooting fills it:
**Swift Arrow** is a 1.5 sec cast that hits for 330 and gives 10 focus (hold the key to keep shooting).
Focus counts in **tens**: an artifact can set a `unit`, and every ability's cost and gain is multiplied
by it, so Harvest's cost of 5 is 50 focus and Ricochet's 2 is 20, while the same abilities cost 10 and 4
imps on the book, which counts imps in twos. For that to hold, shared trees may only change costs and gains by a %, never a
flat amount (the data test checks).

The bow's own tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Sharp Eye | 2 | +3/6% critical chance |
| 1 | Fletching | 2 | Swift Arrow gives 1/2 more focus |
| 1 | Deep Quiver | 2 | 20/40 more focus to hold |
| 2 | Piercing Shot (needs Sharp Eye) | 2 | Every critical hit you deal, from any damage, gives 1/2 focus |
| 2 | Steady Aim | 2 | Swift Arrow casts 0.25/0.5 sec slower, and deals and gives 16.67/33.33% more (in proportion to its 1.5 sec) |
| 2 | Double Nock | 2 | +3/6% echo |
| 3 | Rapid Fire (needs Steady Aim) | 2 | After Swift Arrow hits, it casts 0.1/0.2 sec faster until you use any other ability |
| 3 | Focused Mind (needs Fletching) | 2 | 1/2 focus every 5 sec |
| 4 | Overdraw (needs Rapid Fire) | 1 | Abilities cost 50% more focus and deal 50% more damage |
| 4 | Barbed Arrows (needs Focused Mind) | 1 | Swift Arrow leaves a 5 sec bleed (25 a sec) that gives a quarter of the arrow's focus back over those 5 sec |

Barbed Arrows' bleed lasts 5 sec, and Potency and duration talents don't lengthen it (`fixedDuration`).
It never stacks: another arrow on a bleeding target adds 5 sec to the one bleed (`addsDuration`).
Over its time it gives back a quarter of the focus its arrows gave (all of it before the 29 Nov pacing
pass), Fletching and Steady Aim included, through the `trickle` action: one tick a second in whole
focus, with what doesn't divide carried to the next tick, so 12 focus gives 3 more as 0, 1, 0, 1, 1. A
second arrow adds its share and 5 more ticks to the same trickle (`extends`), so the bleed pays at the
same rate for longer, not twice as fast. Rapid
Fire's buff has no timer: a buff can set `lostUnless`, and using an ability that doesn't match it ends
the buff.
Focused Mind uses the `second` event, which fires once a second (a proc with `every: 5` goes off every
5 sec).

| Made for the bow | |
| --- | --- |
| Volley | free, off the global cooldown: your next single-target ranged spell also hits the 2 enemies nearest its target, for twice the cost |
| Ruinbolt (Ruin Shot) | 2.5 sec cast, 15 sec cooldown, spends all your focus (30 at least) |
| Ricochet (Ricochet Shot) | 1.5 sec cast, 6 sec cooldown, bounces to 3 more enemies (20 focus) |

## The tanks

A tank's three role slots are typed (`src/trees/tank/abilities.ts`): slot 2 holds a **damage
reduction** ability (`kind: 'reduction'`), slot 3 a **transfer** ability that takes damage for the group
(`kind: 'transfer'`), and slot 4 a **damage** ability, shared with damage dealers: any of their spells
(and weapon strikes the tank's weapon can make), plus the tank's own Provoke and Tremor. Fervor fills
the ultimate slot, mobility is shared, and the tank group buffs fill slot 7.

| Slot | Tank ability | |
| --- | --- | --- |
| Reduction | **Retribution** | Passive. Whenever damage reaches you, every enemy within 8 yd takes 250, and you heal for 50% of what it dealt (`lifesteal`). At most once a second |
| Reduction | Stand Firm (first version) | 40% less damage taken for 8 sec, off the global cooldown (45 sec cooldown) |
| Reduction | Shield Block (first version) | Needs a shield (`needs: 'shield'`): a 2,000 shield on you for 6 sec, 2 charges (3 points) |
| Transfer | **Shared Burden** | Aura. 15% of the damage each ally takes comes to you instead (the `transfer` stat, "Taken for allies"), unless the hit is more than that ally's maximum health. It goes through your damage reduction and shields, and gives fervor and sets off Retribution like any damage you take |
| Damage | Provoke (first version) | Taunts the enemy under your crosshair from 30 yd for 6 sec, off the global cooldown (8 sec cooldown) |
| Damage | Tremor (first version) | Hits every enemy within 8 yd of you for 260 and taunts them for 4 sec (2 points of resource) |

Retribution and Shared Burden are designed, with their talents to come: a tree with no talents yet
shows "Talents to come" (the 18-rank rule applies once it has any). A passive can now have a cooldown,
and a `hurt` event fires whenever damage reaches you.

A **taunt** (`taunt` on a damage effect) makes every enemy it hits swing only at you for that long,
even when the boss would hit another tank. In the arena **you take the first tank's place**: you start
where it stood, the boss and its adds hit you, and in fights with a bot healer the bot heals from your
usual spot. In the raid the boss still swaps between you and the off tank every 20 sec, so Provoke
pulls it back.

The **Sword & Shield** (first version) is the block tank: traits `blade` and `shield`. **Fervor** starts
empty, holds 100 and counts in tens. **Shield Bash**, its main attack, hits for 300 and gives 5 fervor.
The damage you take gives more: 0.4 fervor for each 1% of your maximum health it takes, after damage
reduction and even what a shield soaks, but only the first 10% of your health in any one second counts
(`resourceFromDamage` and `damageResourceCap`, "Fervor from damage" and "Damage counted"). So a 42% hit
gives 4, and so do ten 1% ticks in one second. Its tree: damage reduction, more fervor from bashes and
from damage, bigger and longer shields, shields on crits, and damage reduction when you spend fervor.

The **Greatsword** (first version) is the parry tank: traits `blade` and `large`, no shield. **Wide
Swing**, its main attack, hits its target and every enemy within 5 yd of it for 220, so it holds packs,
and gives 7 **momentum** (starts empty, holds 100, counts in tens). It **parries** 15% of melee swings
(the boss's and its adds', not pulses or pools), and every parry gives 10 momentum. **Parry** is a new
stat (`parry`) and a new event (`parry`, its enemy is the one that swung), so its tree can strike back
(Riposte), make the next swing hit harder (Counterstroke) and give parry when you spend.

The **Parrying Daggers** (first version, 6 Dec 2026; "a dagger tank, which is the dagger melee
animation") is the evasion tank: traits `blade`, `dagger` and `melee`, no shield. **Guard Strike**, its
main attack, every 1.5 sec, hits for 40 and gives 7.5 **edge** (starts empty, holds 100, counts in tens).
It parries 10% of melee swings and dodges 10% of hits; every parry gives 8 edge. Its tree: parry and
dodge, more edge from strikes and parries, Riposte (strike back on a parry), damage reduction, Counter
Rhythm (a parry makes the next Guard Strike hit harder), Steel Dance (parry when you spend) and
Whirling Guard, the keystone (Guard Strike hits around its target, to hold a pack).

## Group buffs

Every character slots one group buff for their role. It's passive: you and your group get its stats,
and its tree adds more. Healers pick more maximum health or more healing received. Damage dealers pick
Haste, Critical or Damage. Tanks get Damage reduction, Dodge or Speed. Like an ultimate's, a group
buff's tree is small: 5 points, 5 talents, 9 ranks.

## Mobility

Mobility trees are small, like the ultimate's: 9 ranks, 5 points to spend. **Teleport** goes 15 yd the
way you're moving every 15 sec, but not while you cast. Its tree:

| Row | Talent | Ranks | What it does |
| --- | --- | --- | --- |
| 1 | Phase Shift | 3 | Cooldown 1.5/3/4.5 sec shorter |
| 1 | Far Reach | 3 | Goes 3/6/9 yd farther |
| 2 | Double Blink (needs Phase Shift) | 1 | 2 charges, but each takes 50% longer to come back |
| 2 | Spellstride | 1 | Teleport while casting, and the cast goes on |
| 3 | Recall (needs Far Reach) | 1 | Teleport again within 4 sec to go back where you were, for free |

Spellstride lifts the ability's `notWhileCasting` with a `whileCasting` mod; Recall adds a
`returnWindow` to the teleport (shown as a Recall buff while it's open). Dash keeps Long Stride, Quick
Recovery, Fleetfoot, Triple Dash and Evasion; Sprint keeps Fleet, Stamina, Wind Runner, Unstoppable and
Marathon.

## Gear and stats

Twelve trinket slots, as in the overview: item level sets Power (a %, three times the overview's,
see below) and Health, rarity sets the size of the two stats (common a quarter of epic, uncommon a
half, rare three quarters), and Echo and Minion power take one of the two. Each stat has its own scale
(`FULL_EPIC_MAX` in `src/game/gear.ts`), set so twelve epic items all leaning toward it reach at most:

| Haste | Critical | Crit damage | Potency | Echo | Minion power |
| --- | --- | --- | --- | --- | --- |
| 30% | 50% | 50% | 30% | 30% | 5% |

So an epic item carries a twelfth of the cap at 150% (Haste 2.5%, Critical 4.17%), two thirds of that
when even. Click a slot to make a test trinket, or pick a **Gear set** preset. Hover a stat
for where it comes from.

Items have **names**, as in WoW, and the name is all that's unique: you can't wear two items with the
same name (in any case), and nothing else limits a stat pair. Name an item in the forge, or leave it
to be named from its slot and stats ("Ring of Peerlessness"); those names never clash, so twelve Haste
and Critical items, one per slot, can all be worn.

Each trinket has a **balance**: its stats split anywhere from 150% / 50% to 50% / 150% in steps of 5%
(a slider in the forge; 100% / 100% is even). An epic Haste and Critical item can be 2.5% / 1.4%,
1.7% / 2.8% (even), 0.8% / 4.2% and anything between, never past 150% / 50%. An unnamed item that
leans starts its name with its bigger stat's word (Quick, Keen, Brutal, Enduring, Echoing, Lordly):
"Quick Ring of Peerlessness". Items saved before the slider keep their balance (150% / 50% or even).

The **Gear set** picker has prebuilt sets in four groups:

- **Main stat** (epic, item level 120): one set per stat, Haste, Critical, Crit damage, Potency, Echo
  and Minion power. All 12 items lean all the way toward the stat, so each set reaches its stat's
  cap (Haste main: +30% Haste), going round its pairs for the second stat.
- **Even split** (100% / 100% on every item): the **Even mix** (epic, item level 120: Haste and Potency
  8.3%, Critical and Crit damage 11.1%, Echo 5%, Minion power 0.83%), and sets of one pair in all 12 slots:
  Critical and Haste, Potency and Haste (common, item level 60), Haste and Potency (rare 100). The
  overview's own example set is there too.
- **Pairs, even** (epic, item level 120): every one of the 14 stat pairs in all 12 slots at 100% /
  100% ("Haste / Critical": 20% Haste, 33.3% Critical).
- **Pairs, one main, one low** (epic, item level 120): every pair leaning all the way either way, 28
  sets ("Critical main, Haste low": 50% Critical, 10% Haste).

Every gear stat has an **icon** (Haste a lightning bolt, Critical a crosshair, Crit damage a burst,
Potency an hourglass, Echo ripples, Minion power a skull). An equipped slot shows its two stats' icons,
the bigger stat's bigger, and the icons also mark the item cards, the forge and the stat sheet.

- **Power** is your base, and it comes from two places only, added together: your level (+0% at level
  1, +200% at level 60, `levelPower`) and your trinkets (0.315 per item level). No talent or buff gives
  it; the data test fails if one does.
- **Damage** (group buffs: Sharpened Will) is % more damage, a multiplier of its own on top of Power.
- **Health** grows with level too: 800 at level 1, 2,400 at level 60, plus trinkets.
- **Haste** speeds casts, the global cooldown and ticks. It never shortens a duration, so HoTs and zones fit in more ticks.
  A HoT, DoT or zone whose duration isn't a whole number of ticks ends on a **part tick**: 18 sec at a
  tick every 0.83 sec is 21.6 ticks, and the last 0.6 heals 60% of a tick. (Rolling stacks, which each
  keep their own timer, don't.) Ability text gives over-time effects as "150 every 1 sec for 18 sec,
  for a total of 2,700" (`overTime`), and tooltips count part ticks too.
- **Critical** and **Crit damage** set crit chance and size (crits land for 150% plus Crit damage).
- **Potency** lengthens HoTs, zones, shields and buffs: duration × (1 + Potency).
- **Echo** is a chance to cast an ability again for free. Movement never echoes.
- **Dodge** is a chance to avoid a hit completely. Like Damage reduction it never comes from items; Dash
  talents give it.
- **Parry** is a chance to turn aside an enemy's melee swing. It never comes from items: the Greatsword
  and its talents give it.

**The math.** Every heal, shield and damage number is the ability's **base × (1 + Power)**, and
everything else multiplies on top: talent bonuses, Damage, conditional bonuses, minion power, crits.
With +100% Power an ability with a base of 10 deals 20, and a talent giving 10% more direct damage makes
it 22. The base is a third of the number written in the tree data, which is written for a level 60
hero with nothing on (+200% Power from level alone), so a level 1 hero hits, heals and shields for a
third of a level 60 one (`LEVEL_GROWTH` in `src/talents/levels.ts`). **Ability numbers** shows the base
in grey. The test arena scales with you: at a lower level the boss, its adds, the bots and every hit
you take shrink the same way, so a fight is as hard at any level.

The stat sheet shows Power and Health together at the top with the resource, then **Secondary**
(Haste, Critical, Crit damage, Potency), **Defensive** (Damage reduction, Dodge, and Parry once
something gives it) and **Extra** (Echo, Minion power, Speed and anything only talents or a weapon
give, like Fervor from damage).

**Ability numbers**, under the trees, shows every number on every slotted ability. Numbers flash green
when they improve and red when they drop, with the base (no Power, nothing equipped or learned) in grey.

## Test arena

**Chances come from decks, not dice rolls.** A 1% chance is a deck of 100 cards with one winner. Each
time the chance comes up, a card is drawn and thrown away, and when the deck is empty it's shuffled
whole again. So a 1% chance comes up exactly once in every 100 tries and a 25% chance 25 times, and bad
luck can't run past the end of a deck. Every source of chance has its own deck: each ability's crits,
each talent's proc, echo, dodge, parry, and sparing imps. If a chance changes partway through a deck
(more crit from a buff), the winners left are recounted from the new chance (`src/game/sim/deck.ts`).

Pick a fight (Practice, Target dummies, a 4-player dungeon boss or an 8-player raid boss), then click the
arena or press an ability key. Healers start on Practice, damage dealers and tanks on Target dummies.
The boss fights send waves of adds; when you're a damage dealer or a tank, a bot heals the group, and a
tank takes the bot tank's place. Move with W A S D. Heals go to the lowest-health ally in range, zones land on that
ally, and Dash and Teleport go the way you're moving (or toward the crosshair). Hold a key to keep
casting it. Step out of the red pools.

**You can't cast and move.** An ability with a cast time won't start while you walk ("You can't cast
while moving"), and once a cast starts, walking waits until it ends. Instant abilities work on the
move, and Dash and Sprint still work mid-cast. Teleport doesn't, unless you take Spellstride.

The meter shows healing per ability, overheal and crits, plus where your mana went and came from. The
boss damage slider and "Nobody dies" make it easier or harder. Leaving the arena pauses the fight; change
gear or talents and come back to carry on with the new numbers.

## Interface

The **Interface** tab prototypes the game's front-end screens on a 16:9 screen, with made-up data:
there's no account, server or real login. The strip above it jumps straight to any screen, and
**Reset prototype** puts the sample characters back. The arrow keys, Enter and Esc drive every screen
the way a pad will, and each screen lists its keys.

- **Title**, then straight to your characters.
- **Characters, around a campfire**: four character slots, shown as your characters sitting around a
  campfire in the woods at night. Left and right (or a click) choose a seat; the selected character
  stands up, and its level, role, artifact and zone show under the fire. **Create character** makes a
  new one for an empty seat, and **Delete** (with a confirm step) empties a seat; the others keep theirs.
- **Play offline or Play online**, under the fire, is how you go in. Up and down switch between them
  and Enter plays. Offline is solo with AI bots, with progress saved on the device. Online puts you in
  an instance with other players: there's no server to pick. The first time you play online in a
  session you log in (a pretend login: any name and password work), and on the way in the server checks
  the progress saved on the device. A character with progress the server hasn't seen yet (made or
  played offline) is tagged *Not synced* until then.
- **Create**, on one page: race and starting point, appearance (placeholder body, skin and hair),
  then at the bottom the name and surname with **Create character** under them. A new character starts
  with **no artifact**, in plain underclothes, and finds one in the game. Race and starting point are
  already choices with one option each (Human, Wakeyard): adding orcs or another starting point is an
  entry in `origins.ts`. Each part of the name is one word of 2 to 12 letters, no letter three times in
  a row and not reserved, shown with a capital first letter; the whole name must be free (not yours,
  not anyone else's).
- Going in shows a loading screen, then a placeholder for the world, with the game menu on Esc (log
  out back to the fire, exit to title).

The characters are kept in this browser (`legendsmith.interface.v3`); nothing else is, so a reload
starts at the title like the game. Everything lives in `src/components/interface/`: the screens, the
rules with their tests (`names.ts`, `roster.ts`, `origins.ts`, `keys.ts`, `flow.ts`, `appearance.ts`) and the fake
data (`fake.ts`). The figures are placeholders drawn from the appearance and the artifact, standing or
sitting on a log, and the campfire scene is `CampScene.tsx`.

## Editing trees

Everything lives in `src/trees/`:

- `index.ts`: the point rules, the artifacts, the list of trees and the starting loadout.
- `healer/`: the Lifewarden Staff, the Tome of Dawn, the Grovekeeper Bow (`grovekeeper.ts`), the heals
  (`heals.ts`, Healing Aura in `aura.ts`, Grove Sprites and Healing Totem in `grove.ts`) and the
  ultimates. `mobility.ts`: Dash, Teleport, Sprint.
- `tank/`: the Sword & Shield, the Greatsword, the Parrying Daggers and the tank abilities. `spear.ts`: the
  Spear; `melee.ts`: Heavy Strike and Cleave; `frenzy.ts`: Frenzy; `sword.ts`: the Blightblade;
  `daggers.ts`: the Twin Daggers, Poison, Fan of Knives and Eviscerate; `archery.ts`: Ruinbolt and Ricochet.
- `plague.ts`: the Plague tree from `Plague - Skill Tree.pptx`, with placeholder icons.
- `playtest.ts`: made-up necromancer abilities so every damage slot has options.

**Add a display-only tree:** copy `plague.ts`, set its `kind` (`damage`, `heal`, `cooldown` or
`mobility`) and, for role and cooldown abilities, its `role`, and add it to `TREES`. Point `artFolder` at
a folder in `../Art` and name icons by file name without `.png`. Leave `artFolder` out to use placeholders.

**Per-rank values** go in braces, one per rank: `"by {0.5/1/1.5} sec"` shows 0.5 at rank 1, 1 at rank 2,
and so on. The tooltip shows the current and next rank, like WoW.

**Make a tree playable:** give it a `spec` (cost, cast time, cooldown, charges and a list of effects)
and write its talents with `talent()` from `authoring.ts`, which keeps the text and the numbers in step:

```ts
talent({
  id: 'verdant',
  name: 'Verdant',
  row: 0,
  col: 0,
  per: [6, 12, 18],
  text: 'Your heal-over-time effects heal {}% more.',
  does: (v) => [more('amount', 'hot', v)],
})
```

**The ability's card text** (`spec.text`) is a template the tooltip fills in with the live numbers, so it
follows haste, gear and talents. The game writes its cards from the same template with its own numbers
(`KitText.cs`), so it stays a template, never code. The words are listed at the top of `src/game/template.ts`:

```ts
text:
  'Shoots the enemy nearest your crosshair within {yd(range)} yd for {int(e0.amount)} damage.' +
  '{if e0.radius > 0} Every enemy within {yd(e0.radius)} yd of it is hit too.{end} Costs {counted(cost)}.',
```

`{if …}{else}{end}` is how a talent changes the sentence (Trick Shot gives Ruinbolt a radius, so the line
about splash appears). A new word in `template.ts` has to be taught to the game's `KitText.cs` too.

What a talent can do (`src/game/types.ts`): change a number on whatever it matches (`more`, `plus`,
optionally only when the target is low, has your HoT or stands in your zone), change a character stat
(`stat`), add an effect to an ability (`grant`), or react to an event (`proc`: on cast, heal, crit, hit,
zone tick or expiry) with an action such as restoring mana, applying an effect, extending HoTs,
cutting cooldowns or giving a buff. The arena runs on the same numbers as the tooltips, so a new tree
works there without code changes.

If tree data has a mistake (an unknown `requires`, two talents in one cell, missing art, the wrong number
of rank values, a playable talent with no effects, a tree in the wrong kind of slot), the page lists it at
the top. `npm test` checks the same things, plus the talent rules, gear, the live numbers and the arena.
