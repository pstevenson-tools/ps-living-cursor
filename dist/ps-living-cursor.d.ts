export type Effect = 'liquid' | 'plankton' | 'fire' | 'dust' | 'wind';
/** Which settings do something depends on the effect. See effectSettings(). */
export type EffectSettings = {
  size?: number; blur?: number; bend?: number; wobble?: number; accent?: string; words?: string; picture?: string;
  amount?: number; afterglow?: number; reach?: number; current?: number; twinkle?: number;
  heat?: number; rise?: number; flicker?: number; sparks?: number; glow?: string | number;
  angle?: number; stir?: number; drift?: number; spin?: number; pull?: number; trail?: number;
  color?: string; page?: string;
};
export function effectSettings(effect: Effect): Record<string, string | number>;
export function livingCursor(box: HTMLElement, options?: { effect?: Effect } & EffectSettings): { set(next: EffectSettings): void; stop(): void };
