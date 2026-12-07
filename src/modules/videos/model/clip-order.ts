export const CLIP_ORDERS = ["newest", "best"] as const;

export type ClipOrder = (typeof CLIP_ORDERS)[number];
