import { STAGES } from '../engine/stages';
import { StageDefinition } from '../engine/types';

const STORAGE_KEY = 'bara_kanji_99_stages_v1';
const VERIFIED_KEY = 'bara_kanji_99_verified_v1';

export const CHAPTER_RANGES = [
  { chapter: 1, label: '第1章 (1-10): 基本の合体と分解', from: 1, to: 10 },
  { chapter: 2, label: '第2章 (11-20): 自然・天気の漢字', from: 11, to: 20 },
  { chapter: 3, label: '第3章 (21-30): 門と囲い', from: 21, to: 30 },
  { chapter: 4, label: '第4章 (31-40): 人と心の漢字', from: 31, to: 40 },
  { chapter: 5, label: '第5章 (41-50): 音・光・時間', from: 41, to: 50 },
  { chapter: 6, label: '第6章 (51-60): 道具・破壊と構築', from: 51, to: 60 },
  { chapter: 7, label: '第7章 (61-70): 3段・4段の多段合成', from: 61, to: 70 },
  { chapter: 8, label: '第8章 (71-80): 解体とリサイクル', from: 71, to: 80 },
  { chapter: 9, label: '第9章 (81-90): 連動・複数ユニット', from: 81, to: 90 },
  { chapter: 10, label: '第10章 (91-99): 免許皆伝・漢字創世', from: 91, to: 99 },
];

export function toJaStageNumber(id: number): string {
  const digits = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (id <= 0 || id > 99) return `第${id}問`;
  if (id < 10) return `第${digits[id]}問`;
  const tens = Math.floor(id / 10);
  const ones = id % 10;
  const tenPart = tens === 1 ? '十' : `${digits[tens]}十`;
  return `第${tenPart}${digits[ones]}問`;
}

export function createBlankStage(id: number): StageDefinition {
  const ch = CHAPTER_RANGES.find((c) => id >= c.from && id <= c.to);
  return {
    id,
    jaNumber: toJaStageNumber(id),
    title: `新しい問題 ${id}`,
    tag: ch ? `第${ch.chapter}章` : '自作',
    parMoves: 12,
    isDark: false,
    hints: ['', '', ''],
    layout: [
      '###########',
      '#.........#',
      '#.........#',
      '#.........#',
      '#.........#',
      '#.........#',
      '#.........#',
      '###########',
    ],
    playerStart: { x: 2, y: 3 },
    entities: [],
  };
}

export class StageStore {
  private customStages = new Map<number, StageDefinition>();
  private verifiedMap = new Map<number, number>(); // stageId -> shortestMoves

  constructor() {
    this.loadFromLocalStorage();
  }

  private loadFromLocalStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StageDefinition[];
        for (const s of parsed) {
          if (s && typeof s.id === 'number' && s.id >= 1 && s.id <= 99) {
            this.customStages.set(s.id, s);
          }
        }
      }
      const vRaw = window.localStorage.getItem(VERIFIED_KEY);
      if (vRaw) {
        const parsedV = JSON.parse(vRaw) as Record<string, number>;
        for (const [k, v] of Object.entries(parsedV)) {
          this.verifiedMap.set(Number(k), v);
        }
      }
    } catch {
      // 壊れたデータは無視して初期状態から開始
    }
  }

  private persist(): void {
    if (typeof window === 'undefined') return;
    const arr = Array.from(this.customStages.values()).sort((a, b) => a.id - b.id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    const vObj: Record<string, number> = {};
    for (const [k, v] of this.verifiedMap.entries()) {
      vObj[String(k)] = v;
    }
    window.localStorage.setItem(VERIFIED_KEY, JSON.stringify(vObj));
  }

  public getStage(id: number): StageDefinition | undefined {
    const custom = this.customStages.get(id);
    if (custom) return structuredClone(custom);
    const official = STAGES.find((s) => s.id === id);
    return official ? structuredClone(official) : undefined;
  }

  public getOrCreateStage(id: number): StageDefinition {
    return this.getStage(id) ?? createBlankStage(id);
  }

  public hasStage(id: number): boolean {
    return this.customStages.has(id) || STAGES.some((s) => s.id === id);
  }

  public isCustom(id: number): boolean {
    return this.customStages.has(id);
  }

  public saveStage(stage: StageDefinition): void {
    const clean: StageDefinition = structuredClone({
      ...stage,
      jaNumber: toJaStageNumber(stage.id),
    });
    this.customStages.set(clean.id, clean);
    this.persist();
  }

  public deleteCustomStage(id: number): void {
    this.customStages.delete(id);
    this.verifiedMap.delete(id);
    this.persist();
  }

  public setVerified(id: number, shortestMoves: number): void {
    this.verifiedMap.set(id, shortestMoves);
    this.persist();
  }

  public getVerifiedMoves(id: number): number | undefined {
    return this.verifiedMap.get(id);
  }

  public getAllPopulatedStages(): StageDefinition[] {
    const list: StageDefinition[] = [];
    for (let id = 1; id <= 99; id++) {
      const s = this.getStage(id);
      if (s) list.push(s);
    }
    return list;
  }

  public getProgressCount(): { populated: number; verified: number; total: number } {
    let populated = 0;
    let verified = 0;
    for (let id = 1; id <= 99; id++) {
      if (this.hasStage(id)) populated++;
      if (this.verifiedMap.has(id)) verified++;
    }
    return { populated, verified, total: 99 };
  }

  public findFirstEmptySlot(startFrom = 11): number {
    for (let id = startFrom; id <= 99; id++) {
      if (!this.hasStage(id)) return id;
    }
    return 99;
  }

  public exportAllAsJson(): string {
    return JSON.stringify(this.getAllPopulatedStages(), null, 2);
  }

  public importFromJson(jsonText: string): number {
    const parsed = JSON.parse(jsonText);
    const items: StageDefinition[] = Array.isArray(parsed) ? parsed : [parsed];
    let count = 0;
    for (const s of items) {
      if (
        s &&
        typeof s.id === 'number' &&
        s.id >= 1 &&
        s.id <= 99 &&
        Array.isArray(s.layout) &&
        s.layout.length === 8
      ) {
        this.saveStage(s);
        count++;
      }
    }
    return count;
  }

  public formatStageAsTypeScript(stage: StageDefinition): string {
    const ents = stage.entities
      .map((e) => {
        const extras: string[] = [];
        if (e.isHard) extras.push('isHard: true');
        if (e.isHeavyIron) extras.push('isHeavyIron: true');
        if (e.role) extras.push(`role: '${e.role}'`);
        const tail = extras.length ? `, ${extras.join(', ')}` : '';
        return `      { char: '${e.char}', x: ${e.x}, y: ${e.y}${tail} },`;
      })
      .join('\n');

    const layoutLines = stage.layout.map((row) => `      '${row}',`).join('\n');
    const hintsLines = stage.hints
      .map((h) => `      '${h.replace(/'/g, "\\'")}',`)
      .join('\n');

    return `  {
    id: ${stage.id},
    jaNumber: '${toJaStageNumber(stage.id)}',
    title: '${stage.title.replace(/'/g, "\\'")}',
    tag: '${stage.tag.replace(/'/g, "\\'")}',
    parMoves: ${stage.parMoves},${stage.isDark ? '\n    isDark: true,' : ''}
    hints: [
${hintsLines}
    ],
    layout: [
${layoutLines}
    ],
    playerStart: { x: ${stage.playerStart.x}, y: ${stage.playerStart.y} },
    entities: [
${ents}
    ],
  },`;
  }
}
