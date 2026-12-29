// Data-driven Quest, XP, Explorer Rank, and Codex Artifact Progression Engine.
// Evaluates mission step completion reactively against NetworkSim diagnostics + player interactions.

const RANKS = [
  { minXp: 0, ka: 'კადეტი-მკვლევარი', en: 'Cadet Explorer' },
  { minXp: 150, ka: 'პაკეტების ნავიგატორი', en: 'Packet Navigator' },
  { minXp: 350, ka: 'ორბიტალური არქიტექტორი', en: 'Orbital Architect' },
  { minXp: 600, ka: 'ციფრული კოსმოსის მაგისტრი', en: 'Digital Cosmos Master' },
  { minXp: 1450, ka: 'სილიკონის ბირთვების ინჟინერი', en: 'Silicon Core Engineer' },
  { minXp: 2150, ka: 'დედადაფის უზენაესი არქიტექტორი', en: 'Supreme Motherboard Architect' },
  { minXp: 2950, ka: 'ციფრული სამყაროების ლეგენდა', en: 'Legend of Digital Worlds' },
];

export class QuestManager {
  constructor(missions, artifacts) {
    this.missions = missions;   // ordered array of mission definitions
    this.artifacts = artifacts; // array of codex artifact definitions
    this.reset();
  }

  reset() {
    this.xp = 0;
    this.completedMissions = new Set();
    this.collectedArtifacts = new Set();
    this.talkedNpcs = new Set();
    this.activeMissionIndex = 0;
  }

  serialize() {
    return {
      xp: this.xp,
      completedMissions: [...this.completedMissions],
      collectedArtifacts: [...this.collectedArtifacts],
      talkedNpcs: [...this.talkedNpcs],
      activeMissionIndex: this.activeMissionIndex,
    };
  }

  hydrate(data) {
    if (!data) return;
    this.xp = Number(data.xp) || 0;
    this.completedMissions = new Set(data.completedMissions ?? []);
    this.collectedArtifacts = new Set(data.collectedArtifacts ?? []);
    this.talkedNpcs = new Set(data.talkedNpcs ?? []);
    this.activeMissionIndex = Math.min(this.missions.length - 1, Math.max(0, Number(data.activeMissionIndex) || 0));
  }

  static rankForXp(xp, lang = 'ka') {
    let cur = RANKS[0], next = RANKS[1] ?? null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        cur = RANKS[i];
        next = RANKS[i + 1] ?? null;
      }
    }
    const base = cur.minXp;
    const span = next ? next.minXp - base : 350;
    const pct = next ? Math.min(100, Math.round(((xp - base) / span) * 100)) : 100;
    return { title: cur[lang] ?? cur.ka, xp, nextXp: next?.minXp ?? null, pct };
  }

  rank(lang = 'ka') {
    return QuestManager.rankForXp(this.xp, lang);
  }

  recordNpcTalk(npcId) {
    const first = !this.talkedNpcs.has(npcId);
    this.talkedNpcs.add(npcId);
    if (first) this.xp += 25;
    return first;
  }

  collectArtifact(id) {
    if (this.collectedArtifacts.has(id)) return null;
    const def = this.artifacts.find(a => a.id === id);
    if (!def) return null;
    this.collectedArtifacts.add(id);
    this.xp += def.xp ?? 50;
    return def;
  }

  currentMission() {
    return this.missions[this.activeMissionIndex] ?? null;
  }

  allCompleted() {
    return this.completedMissions.size >= this.missions.length;
  }

  // Evaluates whether the active mission (or subsequent missions if solved ahead) just completed!
  evaluate(diag) {
    const newlyCompleted = [];
    while (this.activeMissionIndex < this.missions.length) {
      const m = this.missions[this.activeMissionIndex];
      if (this.completedMissions.has(m.id)) {
        this.activeMissionIndex++;
        continue;
      }
      if (m.check({ diag, talked: this.talkedNpcs, artifacts: this.collectedArtifacts })) {
        this.completedMissions.add(m.id);
        this.xp += m.xp ?? 120;
        newlyCompleted.push(m);
        if (this.activeMissionIndex < this.missions.length - 1) {
          this.activeMissionIndex++;
        } else {
          break;
        }
      } else {
        break;
      }
    }
    return newlyCompleted;
  }
}
