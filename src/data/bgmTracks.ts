import {BgmTrackId} from '../types/game';

export interface BgmTrackMeta {
  id: BgmTrackId;
  title: string;
  bpm: number;
  iconKind: 'musicbox' | 'sun' | 'rain' | 'acorn' | 'star' | 'tea' | 'firefly';
  description: {
    vi: string;
    en: string;
  };
  accentColor: string;
}

export const BGM_TRACK_META: BgmTrackMeta[] = [
  {
    id: 'music_box_nap',
    title: 'Music Box Nap',
    bpm: 72,
    iconKind: 'musicbox',
    description: {
      vi: 'Hộp nhạc ru ngủ êm dịu, nhịp chậm thư giãn',
      en: 'Gentle lullaby music box chimes · 72 BPM',
    },
    accentColor: '#F472B6',
  },
  {
    id: 'sunbeam_loft',
    title: 'Sunbeam Loft',
    bpm: 88,
    iconKind: 'sun',
    description: {
      vi: 'Giai điệu marimba nắng mai ấm áp',
      en: 'Warm morning marimba arpeggios · 88 BPM',
    },
    accentColor: '#E87A3E',
  },
  {
    id: 'rainy_window',
    title: 'Rainy Window',
    bpm: 80,
    iconKind: 'rain',
    description: {
      vi: 'Hợp âm bossa nhẹ cùng tiếng mưa bên cửa sổ',
      en: 'Soft bossa chords & gentle window rain · 80 BPM',
    },
    accentColor: '#38BDF8',
  },
  {
    id: 'acorn_waltz',
    title: 'Acorn Waltz',
    bpm: 104,
    iconKind: 'acorn',
    description: {
      vi: 'Điệu valse hạt dẻ vui tươi nhịp 3/4',
      en: 'Playful 3/4 woodland waltz · 104 BPM',
    },
    accentColor: '#4CAF50',
  },
  {
    id: 'starlight_lullaby',
    title: 'Starlight Lullaby',
    bpm: 74,
    iconKind: 'star',
    description: {
      vi: 'Hợp âm 7 mơ màng dưới bầu trời sao',
      en: 'Dreamy 7th chords beneath starlight · 74 BPM',
    },
    accentColor: '#A78BFA',
  },
  {
    id: 'honey_tea_time',
    title: 'Honey Tea Time',
    bpm: 84,
    iconKind: 'tea',
    description: {
      vi: 'Kalimba trà mật ong ấm áp buổi chiều · 84 BPM',
      en: 'Warm afternoon kalimba & honeyed chords · 84 BPM',
    },
    accentColor: '#F59E0B',
  },
  {
    id: 'firefly_meadow',
    title: 'Firefly Meadow',
    bpm: 94,
    iconKind: 'firefly',
    description: {
      vi: 'Marimba đồng cỏ đom đóm lung linh · 94 BPM',
      en: 'Breezy twilight marimba & firefly chimes · 94 BPM',
    },
    accentColor: '#34D399',
  },
];

export function getBgmTrackMeta(id: BgmTrackId): BgmTrackMeta {
  return BGM_TRACK_META.find((t) => t.id === id) ?? BGM_TRACK_META[1];
}
