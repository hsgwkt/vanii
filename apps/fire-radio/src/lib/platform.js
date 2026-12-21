/**
 * Apple 系プラットフォーム（iOS / iPadOS / macOS）かを判定する。
 *
 * @param {{ userAgent?: string, platform?: string, userAgentData?: { platform?: string } } | null} [nav]
 * @returns {boolean}
 */
export function isApplePlatform(nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (nav == null) return false;
  const platform = nav.userAgentData?.platform ?? nav.platform ?? '';
  if (/mac|iphone|ipad|ipod/i.test(platform)) return true;
  return /iphone|ipad|ipod|macintosh|mac os x/i.test(nav.userAgent ?? '');
}
