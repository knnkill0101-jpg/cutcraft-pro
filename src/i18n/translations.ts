export type AppLang = 'tr' | 'en';

export const LANG_STORAGE_KEY = 'cutcraft_lang_v1';

export function getActiveLang(): AppLang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'tr') return saved;
  } catch {
    // ignore
  }
  return 'tr';
}

export function setActiveLang(lang: AppLang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
  document.documentElement.lang = lang;
}

const DICT = {
  tr: {
    appTitle: 'CutCraft Pro',
    appTagline: 'CapCut Düzeyinde Çok Katmanlı Video Editörü & Canlı AI Stüdyosu',
    homeBtn: 'Projeler',
    aboutBtn: 'Hakkında',
    exportBtn: 'Dışa Aktar',
    aiBtn: 'AI Stüdyo',
    newProject: '+ Yeni Proje',
    startDemo: 'Demo Projesi ile Başla',
    openProjectFile: 'Proje Dosyası Aç (.cutcraft.json)',
    importMedia: 'Medya İçe Aktar',
    split: 'Böl',
    delete: 'Sil',
    duplicate: 'Çoğalt',
    undo: 'Geri Al',
    redo: 'Yinele',
    play: 'Oynat',
    pause: 'Duraklat',
    snap: 'Mıknatıs',
    markers: 'İşaretçi',
    voiceover: 'Ses Kaydı',
    aboutFreeTag: 'ÜCRETSİZ (FREE) • SATILAMAZ',
    aboutModalTitle: 'Hakkında & Lisans Koşulları',
    aboutModalSub: 'Geliştirici bilgisi, resmi bağlantılar ve ücretsiz kullanım lisansı',
    aboutCreatorLabel: 'Bu programı yapan:',
    aboutCreatorValue: 'by @3DkenArt',
    aboutLicenseHeading: 'Lisans Koşulları & Kullanım Hakkı',
    aboutLicenseText:
      'Bu program by @3DkenArt tarafından geliştirilmiştir. Tüm telif hakları ve lisans koşulları yalnızca @3DkenArt\'a aittir. Bu yazılım kesinlikle satılamaz, ücret karşılığı dağıtılamaz veya ticari amaçla pazarlanamaz; kişisel cihazlarda tamamen ücretsiz (Free) kullanım amacıyla sunulmuştur.',
    aboutR1Title: 'Ücretsiz Kullanım (Free)',
    aboutR1Desc: 'Kişisel Mac, iPhone, iPad, Android, Windows ve Linux cihazlarınızda tamamen ücretsiz kullanabilirsiniz.',
    aboutR2Title: 'Satılamaz / Ticari Değildir',
    aboutR2Desc: 'Ücret karşılığı satılamaz, kiralanamaz veya ticari ürün olarak yeniden dağıtılamaz.',
    aboutR3Title: 'Lisans Sahibi: @3DkenArt',
    aboutR3Desc: 'Yazılımın tüm tasarım, geliştirme ve lisans hakları @3DkenArt\'a aittir.',
    aboutLinksHeading: 'Resmi Projeler & Bağlantılar',
    aboutCardlyDesc: 'Dijital NFC Kartvizit & QR Tarayıcı',
    aboutRunnerDesc: 'Hızlı Masaüstü & Medya İndirme Yöneticisi',
    aboutFootNote: '© 2026 by @3DkenArt — Tüm hakları saklıdır. Ücretsiz kullanım amaçlıdır, satılamaz.',
    close: 'Kapat',
  },
  en: {
    appTitle: 'CutCraft Pro',
    appTagline: 'Multi-Track CapCut-Grade Video Editor & Live AI Studio',
    homeBtn: 'Projects',
    aboutBtn: 'About',
    exportBtn: 'Export',
    aiBtn: 'AI Studio',
    newProject: '+ New Project',
    startDemo: 'Start with Demo Project',
    openProjectFile: 'Open Project (.cutcraft.json)',
    importMedia: 'Import Media',
    split: 'Split',
    delete: 'Delete',
    duplicate: 'Duplicate',
    undo: 'Undo',
    redo: 'Redo',
    play: 'Play',
    pause: 'Pause',
    snap: 'Snap',
    markers: 'Marker',
    voiceover: 'Voiceover',
    aboutFreeTag: 'FREE PERSONAL USE • NOT FOR SALE',
    aboutModalTitle: 'About & License Terms',
    aboutModalSub: 'Creator information, official links, and free personal use license',
    aboutCreatorLabel: 'Created by:',
    aboutCreatorValue: 'by @3DkenArt',
    aboutLicenseHeading: 'License Terms & Usage Rights',
    aboutLicenseText:
      'This software was created and developed by @3DkenArt. All copyright and license terms belong exclusively to @3DkenArt. This software CANNOT be sold, rented, or distributed commercially; it is provided strictly for free personal use.',
    aboutR1Title: 'Free Personal Use',
    aboutR1Desc: '100% free to use across your personal Mac, iPhone, iPad, Android, Windows, and Linux devices.',
    aboutR2Title: 'Not For Sale',
    aboutR2Desc: 'Cannot be sold, rented, or repackaged for commercial profit.',
    aboutR3Title: 'Copyright: @3DkenArt',
    aboutR3Desc: 'All design, engineering, and licensing rights belong to @3DkenArt.',
    aboutLinksHeading: 'Official Projects & Links',
    aboutCardlyDesc: 'Digital NFC Business Card & QR Scanner',
    aboutRunnerDesc: 'Fast Desktop & Media Download Manager',
    aboutFootNote: '© 2026 by @3DkenArt — All rights reserved. Free personal use only, not for sale.',
    close: 'Close',
  },
} as const;

export function t(key: keyof typeof DICT.tr): string {
  const lang = getActiveLang();
  return DICT[lang][key] || DICT.tr[key];
}
