export const CLUSTERS = [
  'ATHIRIVER',
  'EMBAKASI',
  'JOGOO RD',
  'KAJIADO',
  'KANGUNDO RD',
  'KITUI',
  'LANGATA',
  'MACHA A',
  'MACHA B',
  'MBS RD',
  'MWINGI',
  'REMOTE MBS RD',
  'RONGAI',
] as const;

export const CLUSTER_PLACEHOLDERS = CLUSTERS.map((_, index) => `$${index + 1}`).join(', ');

export const CLUSTER_ORDER_CASE = CLUSTERS
  .map((cluster, index) => `WHEN '${cluster}' THEN ${index}`)
  .join(' ');
