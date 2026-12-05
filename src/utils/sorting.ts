import { LibrarySort, MediaEntry } from '../types/media';

export const SORT_OPTION_LABELS: Record<LibrarySort, string> = {
  NAME: 'Title',
  RECENT: 'Date',
  PLAYED_TIME: 'Played time',
  STATUS: 'Status',
  DURATION: 'Length',
  SIZE: 'Size',
  RESOLUTION: 'Resolution',
  PATH: 'Path',
  FRAME_RATE: 'Frame rate',
  TYPE: 'Type',
};

export const ALL_SORT_KEYS: LibrarySort[] = [
  'NAME',
  'RECENT',
  'PLAYED_TIME',
  'STATUS',
  'DURATION',
  'SIZE',
  'RESOLUTION',
  'PATH',
  'FRAME_RATE',
  'TYPE',
];

export function defaultAscendingFor(sort: LibrarySort): boolean {
  return sort === 'NAME' || sort === 'PATH' || sort === 'TYPE';
}

export function directionLabelsFor(sort: LibrarySort): { asc: string; desc: string } {
  switch (sort) {
    case 'RECENT':
    case 'PLAYED_TIME':
      return { asc: 'Oldest', desc: 'Newest' };
    case 'NAME':
    case 'PATH':
    case 'TYPE':
      return { asc: 'A → Z', desc: 'Z → A' };
    case 'DURATION':
      return { asc: 'Shortest', desc: 'Longest' };
    case 'SIZE':
      return { asc: 'Smallest', desc: 'Largest' };
    case 'RESOLUTION':
    case 'FRAME_RATE':
      return { asc: 'Lowest', desc: 'Highest' };
    case 'STATUS':
      return { asc: 'Unwatched first', desc: 'Watched first' };
  }
}

function statusScore(item: MediaEntry): number {
  if (item.playCount === 0 && item.lastPositionMs === 0) return 0; // unwatched
  if (item.durationMs > 0 && item.lastPositionMs >= item.durationMs * 0.92) return 2; // finished
  return 1; // in progress
}

export function sortMediaItems(
  items: MediaEntry[],
  sort: LibrarySort,
  ascending: boolean
): MediaEntry[] {
  const copy = [...items];
  copy.sort((a, b) => {
    let cmp = 0;
    switch (sort) {
      case 'NAME':
        cmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
        break;
      case 'RECENT':
        cmp = a.addedAt - b.addedAt;
        break;
      case 'PLAYED_TIME':
        cmp = a.lastPlayedAt - b.lastPlayedAt;
        break;
      case 'STATUS':
        cmp = statusScore(a) - statusScore(b);
        break;
      case 'DURATION':
        cmp = a.durationMs - b.durationMs;
        break;
      case 'SIZE':
        cmp = a.sizeBytes - b.sizeBytes;
        break;
      case 'RESOLUTION':
        cmp = a.width * a.height - b.width * b.height;
        break;
      case 'PATH':
        cmp = `${a.folderName}/${a.title}`.localeCompare(`${b.folderName}/${b.title}`, undefined, {
          sensitivity: 'base',
        });
        break;
      case 'FRAME_RATE':
        cmp = (a.frameRate || 30) - (b.frameRate || 30);
        break;
      case 'TYPE':
        cmp = a.mimeType.localeCompare(b.mimeType);
        break;
    }
    if (cmp === 0) {
      cmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    }
    return ascending ? cmp : -cmp;
  });
  return copy;
}
