export type SheetGroupId = 1 | 2 | 3 | 4 | 5;

export interface SheetGroupMeta {
  id: SheetGroupId;
  decalSheetId: string;
  count: number;
}

/**
 * The 5 independent Helldivers 2 DecalSheet groups covering all 67 editable capes.
 * Picking up to 1 cape per group allows running up to 5 completely different custom capes simultaneously.
 */
export const SHEET_GROUPS: SheetGroupMeta[] = [
  { id: 1, decalSheetId: '16363889062290023588', count: 35 },
  { id: 2, decalSheetId: '16064443138864374590', count: 16 },
  { id: 3, decalSheetId: '460810856539232617', count: 9 },
  { id: 4, decalSheetId: '10162630974851325513', count: 4 },
  { id: 5, decalSheetId: '968557619530334230', count: 3 },
];

const SHEET_GROUP_MAP = new Map<string, SheetGroupMeta>(
  SHEET_GROUPS.map((g) => [g.decalSheetId, g])
);

export function getSheetGroup(decalSheetId: string): SheetGroupMeta | undefined {
  return SHEET_GROUP_MAP.get(decalSheetId);
}
