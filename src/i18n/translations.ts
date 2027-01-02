import type { Locale } from '../types/editor';

export interface Translations {
  appName: string;
  catalogTitle: string;
  catalogSubtitle: string;
  authorCreditLabel: string;
  authorBilibili: string;
  authorHeybox: string;
  authorGitHub: string;
  authorAntigravity: string;
  searchPlaceholder: string;
  filterAll: string;
  filterLong: string;
  filterShort: string;
  groupAll: string;
  groupShort: string;
  coexistGuideBtn: string;
  coexistTitle: string;
  coexistIntro: string;
  coexistRuleCrossTitle: string;
  coexistRuleCrossDesc: string;
  coexistRuleSameTitle: string;
  coexistRuleSameDesc: string;
  coexistRuleSpecialTitle: string;
  coexistRuleTwin: string;
  coexistRuleMat: string;
  coexistCountUnit: string;
  coexistClose: string;
  catalogCountLabel: string;
  capeNoMaskTag: string;
  capeNoMaskReason: string;
  capeSpecialMaterialTag: string;
  capeSpecialMaterialReason: string;
  capeUnmappedTag: string;
  capeUnmappedReason: string;
  changeCape: string;
  backToCatalog: string;
  confirmLeaveCape: string;
  undo: string;
  redo: string;
  guides: string;
  saveProject: string;
  loadProject: string;
  saveProjectTip: string;
  loadProjectTip: string;
  projectLoadError: string;
  tabDesign: string;
  tabCutout: string;
  cutoutCurrentTitle: string;
  cutoutCurrentBasePrefix: string;
  cutoutManualBadge: string;
  cutoutOriginalShape: string;
  cutoutPresetsTitle: string;
  cutoutBrushTitle: string;
  brushErase: string;
  brushRestore: string;
  brushSize: string;
  brushSymmetry: string;
  fontCatAll: string;
  fontCatZh: string;
  fontCatTactical: string;
  fontCatClassic: string;
  fontCatCreative: string;
  vectorCatAll: string;
  vectorCatBasic: string;
  vectorCatTactical: string;
  vectorCatCelestial: string;
  vectorCatDecor: string;
  cutoutBanner: string;
  cutoutLockedNotice: string;
  cutoutLockedBanner: string;
  cutoutSlotPickerTitle: string;
  cutoutSlotPickerDesc: string;
  exportZip: string;
  exporting: string;
  quality2k: string;
  quality4k: string;
  toolsHeading: string;
  uploadImage: string;
  addText: string;
  addDecal: string;
  layersHeading: string;
  layerEmpty: string;
  baseLayerName: string;
  basePinnedTag: string;
  modeOriginal: string;
  modeMetal: string;
  preview3dTitle: string;
  windOn: string;
  windOff: string;
  expand3d: string;
  collapse3d: string;
  lightDay: string;
  lightStudio: string;
  lightDusk: string;
  lightNight: string;
  inspectorLayer: string;
  inspectorBase: string;
  transformHeading: string;
  centerH: string;
  centerV: string;
  fitSafe: string;
  flipH: string;
  flipV: string;
  reset: string;
  resetParam: string;
  textContent: string;
  fontFamily: string;
  fontWeight: string;
  weightNormal: string;
  weightBold: string;
  weightBlack: string;
  strokeColor: string;
  strokeWidth: string;
  letterSpacing: string;
  rotation: string;
  resizePreviewTip: string;
  materialHeading: string;
  presetSurfaceTitle: string;
  presetMetalTitle: string;
  fillColor: string;
  glossiness: string;
  metallic: string;
  clearcoat: string;
  smoothness: string;
  opacity: string;
  materialsCount: string;
  tipMaterials: string;
  tipGlossiness: string;
  tipMetallic: string;
  tipClearcoat: string;
  tipSmoothness: string;
  tipOpacity: string;
  sharedWarningTitle: string;
  sharedWarningDesc: string;
  guideShoulder: string;
  guideSafeZone: string;
  exportDoneTitle: string;
  exportDoneDesc: string;
  exportFileLabel: string;
  close: string;
  decalPickerTitle: string;
  decalTabVanilla: string;
  decalTabVector: string;
  layerText: string;
  renameLayer: string;
  renameLayerTip: string;
  deleteLayer: string;
  duplicateLayer: string;
  mirrorDuplicateLayer: string;
  moveUp: string;
  moveDown: string;
  lockLayer: string;
  unlockLayer: string;
  lockBase: string;
  unlockBase: string;
  lockedBannerLayer: string;
  lockedBannerBase: string;
  baseLockedTag: string;
  multiSelectedCount: string;
  multiSelectShortcutHint: string;
  modeCloth: string;
  dragReorderTip: string;
  hideLayer: string;
  uploadHint: string;
  zoomFit: string;
  slotPickerTitle: string;
  slotPickerDesc: string;
  slotPickerConfirm: string;
  cancel: string;
}

const zh: Translations = {
  appName: 'HD2 披风工坊',
  catalogTitle: '选择要制作的披风',
  catalogSubtitle: '选择任意披风进入编辑器，支持 2D 图层排版、造型剪裁与 3D 实时预览',
  authorCreditLabel: '作者：',
  authorBilibili: 'B站',
  authorHeybox: '小黑盒',
  authorGitHub: 'GitHub',
  authorAntigravity: '反重力 Antigravity',
  searchPlaceholder: '搜索披风名称…',
  filterAll: '全部',
  filterLong: '长款',
  filterShort: '短款',
  groupAll: '全部组',
  groupShort: '{n}组',
  coexistGuideBtn: '多披风共存说明',
  coexistTitle: '多披风同时启用说明（最多 5 件）',
  coexistIntro:
    '受游戏底层贴图共享机制影响，67 件可编辑披风分别归属于 5 个独立的贴图组（1组 ~ 5组）。想在游戏里同时启用多件互不覆盖的自定义披风，请按分组挑选：',
  coexistRuleCrossTitle: '1. 跨组可同时启用（最多 5 件共存）',
  coexistRuleCrossDesc:
    '从 1组 ~ 5组 中各选 1 件披风分别导出，在 Mod Manager 中可同时启用，图案互不覆盖。',
  coexistRuleSameTitle: '2. 同组内会互相覆盖',
  coexistRuleSameDesc:
    '同一组内的两件披风（例如都在 1组）共用同一张贴图大图；同时启用时，后加载的 Mod 会覆盖先加载的图案（各自的剪裁外轮廓不受影响）。',
  coexistRuleSpecialTitle: '3. 少数特殊联动（建议避开）',
  coexistRuleTwin:
    '同组双生联动：独立先驱 ↔ 无瑕忠诚（1组）、群星与选举之披肩 ↔ 真正的平等先锋（1组）共用贴图坐标，改其中一件另一件也会同步变图。',
  coexistRuleMat:
    '跨组材质共用：群星与选举之披肩(1组) ↔ 慈心闪耀(3组)；审判日 / 真正的平等先锋(1组) ↔ 自由织锦(2组)；后族怀恩披风(3组) ↔ 异见者梦魇(2组)。避开这 3 对即可实现 100% 互不干涉。',
  coexistCountUnit: '{n} 件',
  coexistClose: '我知道了',
  catalogCountLabel: '可选 {n} / 共 {total}',
  capeNoMaskTag: '无独立遮罩，暂不可改',
  capeNoMaskReason: '受游戏底层机制影响，该披风共用默认遮罩而无独立遮罩，暂不支持修改。',
  capeSpecialMaterialTag: '特殊材质结构，暂不可改',
  capeSpecialMaterialReason: '受游戏底层机制影响，该披风采用非标准材质结构，暂不支持修改。',
  capeUnmappedTag: '新款披风，尚未收录索引',
  capeUnmappedReason: '该披风为游戏近期新增款式，工具尚未收录其资源索引，目前无法修改。',
  changeCape: '切换披风',
  backToCatalog: '返回目录',
  confirmLeaveCape: '当前披风有未导出的编辑内容，返回目录会清空画布（可先点击「保存工程」备份）。确定离开吗？',
  undo: '撤销',
  redo: '重做',
  guides: '辅助线',
  saveProject: '保存工程',
  loadProject: '导入工程',
  saveProjectTip: '保存通用排版工程文件，可套用到任意披风 (Ctrl+S)',
  loadProjectTip: '导入 .hd2cape.json 工程并套用到当前所选披风',
  projectLoadError: '无法读取该工程文件，请确认是有效的 .hd2cape.json 文件。',
  tabDesign: '图层设计',
  tabCutout: '剪裁底布',
  cutoutCurrentTitle: '当前方案',
  cutoutCurrentBasePrefix: '基底：',
  cutoutManualBadge: '已手动修剪',
  cutoutOriginalShape: '预设造型',
  cutoutPresetsTitle: '造型预设',
  cutoutBrushTitle: '手动涂抹剪裁',
  brushErase: '擦除',
  brushRestore: '恢复',
  brushSize: '画笔大小',
  brushSymmetry: '左右对称绘制',
  fontCatAll: '全部',
  fontCatZh: '中文',
  fontCatTactical: '军工',
  fontCatClassic: '哥特',
  fontCatCreative: '创意',
  vectorCatAll: '全部',
  vectorCatBasic: '基础几何',
  vectorCatTactical: '军工徽章',
  vectorCatCelestial: '星辰符号',
  vectorCatDecor: '边框装饰',
  cutoutBanner: '剪裁模式：在画布上涂抹以隐藏或恢复披风区域',
  cutoutLockedNotice: '底布已锁定，无法修改剪裁与涂抹',
  cutoutLockedBanner: '剪裁已锁定：请先解锁披风底布后再修改造型',
  cutoutSlotPickerTitle: '选择支持剪裁的替换披风',
  cutoutSlotPickerDesc:
    '当前披风不支持透明镂空，导出后将改为替换下方所选披风，请在游戏中穿戴该披风查看效果：',
  exportZip: '导出 ZIP',
  exporting: '正在打包…',
  quality2k: '2K 快速',
  quality4k: '4K 超清',
  toolsHeading: '添加内容',
  uploadImage: '上传图片',
  addText: '添加文字',
  addDecal: '贴图库',
  layersHeading: '图层',
  layerEmpty: '点击上方添加图片、文字或贴图',
  baseLayerName: '披风底布',
  basePinnedTag: '底布 · 不可删除',
  modeOriginal: '保留原色',
  modeMetal: '纯色金属',
  preview3dTitle: '3D 效果预览',
  windOn: '飘动',
  windOff: '静止',
  expand3d: '放大预览',
  collapse3d: '收起',
  lightDay: '白天',
  lightStudio: '室内',
  lightDusk: '黄昏',
  lightNight: '黑夜',
  inspectorLayer: '图层属性',
  inspectorBase: '披风底布设置',
  transformHeading: '位置与尺寸',
  centerH: '水平居中',
  centerV: '垂直居中',
  fitSafe: '适配黄金区',
  flipH: '水平翻转',
  flipV: '垂直翻转',
  reset: '重置姿态',
  resetParam: '重置此项',
  textContent: '文字内容',
  fontFamily: '字体',
  fontWeight: '字重',
  weightNormal: '常规',
  weightBold: '粗体',
  weightBlack: '特粗',
  strokeColor: '描边颜色',
  strokeWidth: '描边粗细',
  letterSpacing: '字间距',
  rotation: '旋转角度',
  resizePreviewTip: '拖动调整预览高度',
  materialHeading: '材质调节',
  presetSurfaceTitle: '质感预设',
  presetMetalTitle: '金属预设（同步修改颜色）',
  fillColor: '颜色',
  glossiness: '光泽度',
  metallic: '金属度',
  clearcoat: '清漆反光',
  smoothness: '布纹平滑',
  opacity: '透明度',
  materialsCount: '独立材质数',
  tipMaterials:
    '受游戏限制，单件披风最多同时有 4 种不同质感效果（含底布）；超出后，多余图层会自动套用最接近的已有质感。',
  tipGlossiness:
    '控制表面光滑度：越低越粗糙哑光，越高越像丝绸、漆皮或镜面。',
  tipMetallic:
    '控制金属反光强度：0% 为布料等非金属，拉高呈金属光泽。',
  tipClearcoat:
    '在表面叠加一层透明清漆，斜光下会产生类似绸缎或烤漆的亮丽高光。',
  tipSmoothness:
    '控制布料粗糙纹理的平整程度：0% 保留明显织布纹路，100% 细腻光滑。',
  tipOpacity: '控制当前图层在披风上的不透明度（5% ~ 100%）。',
  sharedWarningTitle: '联动生效提示',
  sharedWarningDesc: '受游戏底层机制影响，当前披风与以下披风共用同一套贴图配置，导出后它们也会同步变为本次设计：',
  guideShoulder: '肩折线',
  guideSafeZone: '正面黄金视区',
  exportDoneTitle: 'ZIP 导出成功',
  exportDoneDesc: '模组包已生成，可直接导入 Helldivers 2 Mod Manager 使用。',
  exportFileLabel: '文件',
  close: '完成',
  decalPickerTitle: '贴图库',
  decalTabVanilla: '游戏原版贴图',
  decalTabVector: '几何矢量',
  layerText: '文字',
  renameLayer: '重命名',
  renameLayerTip: '双击重命名',
  deleteLayer: '删除',
  duplicateLayer: '复制',
  mirrorDuplicateLayer: '镜像复制',
  moveUp: '上移',
  moveDown: '下移',
  lockLayer: '锁定',
  unlockLayer: '解锁',
  lockBase: '锁定底布',
  unlockBase: '解锁',
  lockedBannerLayer: '该图层已锁定，无法移动、调整参数或删除',
  lockedBannerBase: '披风底布已锁定，无法修改颜色、材质与剪裁',
  baseLockedTag: '已锁定',
  multiSelectedCount: '已选 {n} 个图层',
  multiSelectShortcutHint:
    '支持快捷键：Ctrl+C 复制、Ctrl+X 剪切、Ctrl+V 粘贴、Delete 删除，或在画布上整体拖动。',
  modeCloth: '普通布料',
  dragReorderTip: '拖动调整图层上下顺序',
  hideLayer: '显隐',
  uploadHint: '支持 PNG / JPG / WebP（可直接拖入画布）',
  zoomFit: '适应视图',
  slotPickerTitle: '选择导出替换的披风',
  slotPickerDesc:
    '该新款披风暂未收录游戏资源映射。请选择下方任意已支持的披风作为替换目标，即可直接导出使用：',
  slotPickerConfirm: '确认并导出 ZIP',
  cancel: '取消',
};

const en: Translations = {
  appName: 'HD2 Cape Studio',
  catalogTitle: 'Choose a Cape',
  catalogSubtitle: 'Select any cape to open the editor with 2D layers, cutout tools & live 3D preview',
  authorCreditLabel: 'Authors:',
  authorBilibili: 'Bilibili',
  authorHeybox: 'Heybox',
  authorGitHub: 'GitHub',
  authorAntigravity: 'Antigravity',
  searchPlaceholder: 'Search cape name…',
  filterAll: 'All',
  filterLong: 'Long',
  filterShort: 'Short',
  groupAll: 'All Groups',
  groupShort: 'G{n}',
  coexistGuideBtn: 'Multi-Cape Guide',
  coexistTitle: 'Using Multiple Custom Capes (Up to 5)',
  coexistIntro:
    'Due to how Helldivers 2 shares cape decal atlases, the 67 editable capes belong to 5 independent texture groups (G1–G5). Pick across different groups to run multiple custom capes simultaneously:',
  coexistRuleCrossTitle: '1. Different Groups Coexist (Up to 5)',
  coexistRuleCrossDesc:
    'Export up to 1 cape from each group (G1–G5) and enable them together in Mod Manager without pattern conflicts.',
  coexistRuleSameTitle: '2. Same Group Overwrites',
  coexistRuleSameDesc:
    'Two capes in the same group share one decal atlas. Enabling both makes the later-loaded mod overwrite the earlier pattern (cutout silhouettes still stay separate).',
  coexistRuleSpecialTitle: '3. Minor Shared-Asset Exceptions',
  coexistRuleTwin:
    'Linked pairs (same pattern): Independence Bringer ↔ Unblemished Allegiance (G1), Stars and Suffrage ↔ Harbinger of True Equality (G1).',
  coexistRuleMat:
    'Cross-group shared materials: Stars and Suffrage (G1) ↔ Blazing Samaritan (G3); Judgment Day / Harbinger of True Equality (G1) ↔ Freedom’s Tapestry (G2); Cloak of Posterity’s Gratitude (G3) ↔ Dissident’s Nightmare (G2). Avoid those 3 pairs for 100% independence.',
  coexistCountUnit: '{n}',
  coexistClose: 'Got It',
  catalogCountLabel: '{n} editable / {total}',
  capeNoMaskTag: 'No independent mask',
  capeNoMaskReason: 'Due to game engine limits, this cape lacks an independent mask and cannot be modified.',
  capeSpecialMaterialTag: 'Special material, unsupported',
  capeSpecialMaterialReason: 'This cape uses a non-standard in-game material structure and is not supported yet.',
  capeUnmappedTag: 'New cape, not indexed yet',
  capeUnmappedReason: 'This recently added cape has not had its game resource IDs indexed yet.',
  changeCape: 'Change Cape',
  backToCatalog: 'Catalog',
  confirmLeaveCape: 'You have unsaved edits on this cape. Returning to the catalog will clear the canvas (tip: Save project first). Leave anyway?',
  undo: 'Undo',
  redo: 'Redo',
  guides: 'Guides',
  saveProject: 'Save',
  loadProject: 'Open',
  saveProjectTip: 'Save a universal layout project usable on any cape (Ctrl+S)',
  loadProjectTip: 'Import a .hd2cape.json project onto the currently selected cape',
  projectLoadError: 'Invalid project file. Please choose a valid .hd2cape.json file.',
  tabDesign: 'Design',
  tabCutout: 'Cut Base',
  cutoutCurrentTitle: 'Current Cutout',
  cutoutCurrentBasePrefix: 'Base: ',
  cutoutManualBadge: 'Custom Brushed',
  cutoutOriginalShape: 'Preset Shape',
  cutoutPresetsTitle: 'Shape Presets',
  cutoutBrushTitle: 'Cutout Brush',
  brushErase: 'Erase',
  brushRestore: 'Restore',
  brushSize: 'Brush Size',
  brushSymmetry: 'Mirror Left / Right',
  fontCatAll: 'All',
  fontCatZh: 'Chinese',
  fontCatTactical: 'Tactical',
  fontCatClassic: 'Gothic',
  fontCatCreative: 'Creative',
  vectorCatAll: 'All',
  vectorCatBasic: 'Basic',
  vectorCatTactical: 'Tactical',
  vectorCatCelestial: 'Celestial',
  vectorCatDecor: 'Frames',
  cutoutBanner: 'Cutout Mode: Paint on canvas to hide or restore cape areas',
  cutoutLockedNotice: 'Cape base is locked. Cutout presets and brush are disabled.',
  cutoutLockedBanner: 'Cutout Locked: Unlock Cape Base to edit silhouette',
  cutoutSlotPickerTitle: 'Choose a Cutout-Supported Cape',
  cutoutSlotPickerDesc:
    'This cape does not support transparency cutouts. Exporting will replace the cape selected below — equip that cape in-game:',
  exportZip: 'Export ZIP',
  exporting: 'Packing…',
  quality2k: '2K Fast',
  quality4k: '4K UHD',
  toolsHeading: 'Add Layer',
  uploadImage: 'Upload',
  addText: 'Text',
  addDecal: 'Library',
  layersHeading: 'Layers',
  layerEmpty: 'Upload an image, add text, or pick from library',
  baseLayerName: 'Cape Base',
  basePinnedTag: 'Base · Fixed',
  modeOriginal: 'Original Color',
  modeMetal: 'Solid Metal',
  preview3dTitle: '3D Preview',
  windOn: 'Wind',
  windOff: 'Still',
  expand3d: 'Expand 3D',
  collapse3d: 'Close',
  lightDay: 'Day',
  lightStudio: 'Indoor',
  lightDusk: 'Dusk',
  lightNight: 'Night',
  inspectorLayer: 'Layer Inspector',
  inspectorBase: 'Cape Base Settings',
  transformHeading: 'Transform',
  centerH: 'Center X',
  centerV: 'Center Y',
  fitSafe: 'Fit Safe Zone',
  flipH: 'Flip H',
  flipV: 'Flip V',
  reset: 'Reset Pose',
  resetParam: 'Reset value',
  textContent: 'Text',
  fontFamily: 'Font',
  fontWeight: 'Weight',
  weightNormal: 'Regular',
  weightBold: 'Bold',
  weightBlack: 'Black',
  strokeColor: 'Stroke Color',
  strokeWidth: 'Stroke Width',
  letterSpacing: 'Letter Spacing',
  rotation: 'Rotation',
  resizePreviewTip: 'Drag to resize 3D preview',
  materialHeading: 'Material',
  presetSurfaceTitle: 'Surface Presets',
  presetMetalTitle: 'Metal Presets (Updates color)',
  fillColor: 'Color',
  glossiness: 'Glossiness',
  metallic: 'Metallic',
  clearcoat: 'Clearcoat',
  smoothness: 'Fabric Smooth',
  opacity: 'Opacity',
  materialsCount: 'Materials',
  tipMaterials:
    'Due to game limits, one cape can use at most 4 distinct material finishes (including the base); extra layers automatically reuse the closest existing finish.',
  tipGlossiness:
    'Controls surface smoothness: lower looks matte and rough, higher looks like silk, vinyl, or mirror metal.',
  tipMetallic:
    'Controls metallic reflection strength: 0% is non-metal (cloth), higher looks like metal.',
  tipClearcoat:
    'Adds a glossy clear coat layer that catches sleek highlights under angled lighting.',
  tipSmoothness:
    'Controls fabric weave flatness: 0% keeps visible woven grain, 100% is completely smooth.',
  tipOpacity: 'Controls this layer’s transparency on the cape (5% – 100%).',
  sharedWarningTitle: 'Linked Cape Notice',
  sharedWarningDesc: 'Due to how the game engine shares texture assets, this cape shares the same mapping with the capes below — exporting will update them to this design as well:',
  guideShoulder: 'Shoulder Fold',
  guideSafeZone: 'Front Golden Zone',
  exportDoneTitle: 'ZIP Exported',
  exportDoneDesc: 'Mod archive ready. Import directly into Helldivers 2 Mod Manager.',
  exportFileLabel: 'File',
  close: 'Done',
  decalPickerTitle: 'Decal Library',
  decalTabVanilla: 'Game Decals',
  decalTabVector: 'Shapes',
  layerText: 'Text',
  renameLayer: 'Rename',
  renameLayerTip: 'Double-click to rename',
  deleteLayer: 'Delete',
  duplicateLayer: 'Duplicate',
  mirrorDuplicateLayer: 'Mirror Duplicate',
  moveUp: 'Move Up',
  moveDown: 'Move Down',
  lockLayer: 'Lock',
  unlockLayer: 'Unlock',
  lockBase: 'Lock Base',
  unlockBase: 'Unlock',
  lockedBannerLayer: 'Layer is locked. Unlock to edit or delete.',
  lockedBannerBase: 'Cape base is locked. Color, material & cutout cannot be edited.',
  baseLockedTag: 'Locked',
  multiSelectedCount: '{n} layers selected',
  multiSelectShortcutHint:
    'Shortcuts: Ctrl+C Copy, Ctrl+X Cut, Ctrl+V Paste, Delete, or drag selected layers together on canvas.',
  modeCloth: 'Cloth',
  dragReorderTip: 'Drag to reorder layer',
  hideLayer: 'Visibility',
  uploadHint: 'PNG / JPG / WebP (or drag onto canvas)',
  zoomFit: 'Reset View',
  slotPickerTitle: 'Choose Replacement Cape',
  slotPickerDesc:
    'This newer cape is not mapped yet. Pick any supported cape below as the export target:',
  slotPickerConfirm: 'Export to Slot',
  cancel: 'Cancel',
};

export const TRANSLATIONS: Record<Locale, Translations> = { zh, en };
