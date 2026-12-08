export function normalizePlatform(platform: string): string {
  if (!platform || typeof platform !== 'string') return '';
  const p = platform.trim().toLowerCase();
  if (p === 'cctv' || p === 'cntv' || p === 'cctv_live' || p === 'cntv_live') return 'cntv';
  if (p === 'migu' || p === 'mg' || p === 'migu_live' || p === 'miguvideo') return 'migu';
  if (p === 'douyu' || p === 'dy') return 'douyu';
  if (p === 'huya' || p === 'hy') return 'huya';
  if (p === 'bilibili' || p === 'bili' || p === 'bstation') return 'bilibili';
  if (p === 'kuaishou' || p === 'ks') return 'kuaishou';
  if (p === 'douyin' || p === 'dyin' || p === 'tiktok') return 'douyin';
  if (p === 'yy') return 'yy';
  return p;
}

export function formatProxyUrl(urlTemplate: string, originalId: string): string {
  if (!urlTemplate || !originalId) return '';
  return urlTemplate
    .trim()
    .replace(/\{\s*(?:id|roomid|channelid|cid|originalid)?\s*\}/gi, originalId)
    .replace(/\$id/gi, originalId)
    .replace(/\$1/g, originalId)
    .replace(/%s/g, originalId);
}
