import { EqualizerState } from '../types/media';

export const EQ_FREQUENCIES = [60, 230, 910, 3600, 14000] as const;
export const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'] as const;

export const EQ_PRESETS: Record<string, [number, number, number, number, number]> = {
  Normal: [3, 0, 0, 0, 3],
  Classical: [5, 3, -2, 4, 4],
  Dance: [6, 0, 2, 4, 1],
  Flat: [0, 0, 0, 0, 0],
  Folk: [3, 0, 0, 2, -1],
  'Heavy Metal': [4, 1, 9, 3, 0],
  'Hip Hop': [5, 3, 0, 1, 3],
  Jazz: [4, 2, -2, 2, 5],
  Pop: [-1, 2, 5, 1, -2],
  Rock: [5, 3, -1, 3, 5],
};

interface AttachedAudioGraph {
  ctx: AudioContext;
  source: MediaElementAudioSourceNode;
  filters: BiquadFilterNode[];
  bassNode: BiquadFilterNode;
  monoMerge?: ChannelMergerNode;
}

const elementGraphMap = new WeakMap<HTMLMediaElement, AttachedAudioGraph>();

export function canAttachWebAudio(uri: string): boolean {
  if (!uri) return false;
  if (uri.startsWith('blob:') || uri.startsWith('data:')) return true;
  try {
    const parsed = new URL(uri, window.location.href);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

export function applyEqualizerToElement(
  el: HTMLMediaElement | null,
  eq: EqualizerState,
  monoAudio = false
): void {
  if (!el) return;
  const src = el.currentSrc || el.src;
  if (!canAttachWebAudio(src)) return;

  try {
    let graph = elementGraphMap.get(el);
    if (!graph) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(el);
      const filters = EQ_FREQUENCIES.map((freq, index) => {
        const filter = ctx.createBiquadFilter();
        filter.type = index === 0 ? 'lowshelf' : index === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1.1;
        filter.gain.value = 0;
        return filter;
      });
      const bassNode = ctx.createBiquadFilter();
      bassNode.type = 'lowshelf';
      bassNode.frequency.value = 90;
      bassNode.gain.value = 0;

      let prev: AudioNode = source;
      for (const f of filters) {
        prev.connect(f);
        prev = f;
      }
      prev.connect(bassNode);
      bassNode.connect(ctx.destination);

      graph = { ctx, source, filters, bassNode };
      elementGraphMap.set(el, graph);
    }

    if (graph.ctx.state === 'suspended') {
      graph.ctx.resume().catch(() => {});
    }

    graph.filters.forEach((filter, idx) => {
      filter.gain.value = eq.enabled ? eq.bandsDb[idx] : 0;
    });
    graph.bassNode.gain.value = eq.enabled ? (eq.bassBoost / 1000) * 10 : 0;
    graph.ctx.destination.channelCount = monoAudio ? 1 : graph.ctx.destination.maxChannelCount || 2;
  } catch {
    // Ignore WebAudio restrictions cleanly so media playback continues uninterrupted
  }
}
