import type { ImageMetadata } from 'astro';

import img01 from '../../photography/WrestlingVsDavidson-7_SnapseedCopy.JPEG';
import img02 from '../../photography/WrestlingVsDavidson-4.jpeg';
import img03 from '../../photography/WrestlingVsDavidson-6.jpeg';
import img04 from '../../photography/WrestlingVsDavidson-9.jpeg';
import img05 from '../../photography/portfolio-23.jpg';
import img06 from '../../photography/edited-new-3.jpg';
import img07 from '../../photography/D3DE46B6-2717-4830-B198-69E09377E3C4.jpeg';
import img08 from '../../photography/DSC00469.jpeg';
import img09 from '../../photography/DSC00332.jpg';
import img10 from '../../photography/DSC00093.jpg';
import img11 from '../../photography/DSC00225.jpg';
import img12 from '../../photography/32EF2805-92FA-4A36-9E8F-61F6266892AE.jpeg';
import img13 from '../../photography/791623F1-A042-4243-B143-842229B06D79.jpeg';
import img14 from '../../photography/DSC_1407-2 copy (1).jpeg';

export type StudyId = 'study-01' | 'study-02' | 'study-03' | 'study-04' | 'finale';
export type ToneMode = 'color' | 'monochrome';
export type AspectFamily = '16:9' | '3:2' | '2:3';
export type RevealSlit = 'horizontal-slit' | 'vertical-slit';

export interface ExhibitionPlate {
  id: string;
  plateNumber: string;
  index: number;
  studyId: StudyId;
  studyLabel: string;
  title: string;
  canonicalFilename: string;
  image: ImageMetadata;
  width: number;
  height: number;
  aspectRatio: number;
  aspectFamily: AspectFamily;
  tone: ToneMode;
  pole: 'still' | 'motion' | 'threshold';
  revealDirection: RevealSlit;
  isStudyAnchor?: boolean;
  objectPosition: string;
  maxDisplayWidth?: number;
  alt: string;
  curatorialNote: string;
}

export interface StudySection {
  id: StudyId;
  numberLabel: string;
  title: string;
  subtitle: string;
  theme: 'dark' | 'light';
  curatorialIntro: string;
}

export const STUDIES: StudySection[] = [
  {
    id: 'study-01',
    numberLabel: 'Study 01',
    title: 'Suspension vs. Blur',
    subtitle: 'Motion and stillness',
    theme: 'dark',
    curatorialIntro:
      'Dragged shutter velocity against frozen mid-air equilibrium, framed by quiet focus before the whistle and a monochrome verdict after.',
  },
  {
    id: 'study-02',
    numberLabel: 'Study 02',
    title: 'Below vs. Above',
    subtitle: 'Submerged line and surface arc',
    theme: 'dark',
    curatorialIntro:
      'A monochrome overhead study of submerged streamline alignment paired with the vivid turquoise arc of a backstroke launch.',
  },
  {
    id: 'study-03',
    numberLabel: 'Study 03',
    title: 'Gravity and Apex',
    subtitle: 'Vertical reach and collision',
    theme: 'dark',
    curatorialIntro:
      'A full 2:3 vertical opening tip anchors an asymmetrical spread of physical box-out torque and an airborne header at the crossbar.',
  },
  {
    id: 'study-04',
    numberLabel: 'Study 04',
    title: 'Silence and Eruption',
    subtitle: 'Ritual, duel, and release',
    theme: 'dark',
    curatorialIntro:
      'Pre-match stillness in golden light gives way to 1v1 lateral tension and dual celebrations in monochrome and saturated color.',
  },
  {
    id: 'finale',
    numberLabel: 'Finale',
    title: 'The Vessel',
    subtitle: 'Stillness containing motion',
    theme: 'light',
    curatorialIntro:
      'The darkroom opens into pure gallery white, where a quiet silhouette holds an entire possession inside a single double exposure.',
  },
];

export const PLATES: ExhibitionPlate[] = [
  {
    id: 'plate-01',
    plateNumber: '01 / 14',
    index: 1,
    studyId: 'study-01',
    studyLabel: 'Study 01: Suspension vs. Blur',
    title: 'Kinetic Void',
    canonicalFilename: 'WrestlingVsDavidson-7_SnapseedCopy.JPEG',
    image: img01,
    width: 6192,
    height: 3480,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'motion',
    revealDirection: 'vertical-slit',
    objectPosition: '50% 45%',
    alt: 'Slow-shutter photograph of two wrestlers locked together in motion blur, burnt-orange singlet and dark singlet sweeping across a pitch-black background.',
    curatorialNote:
      'Dragged shutter exposure reduces the arena to black, leaving trailing arcs of orange and skin as evidence of continuous force.',
  },
  {
    id: 'plate-02',
    plateNumber: '02 / 14',
    index: 2,
    studyId: 'study-01',
    studyLabel: 'Study 01: Suspension vs. Blur',
    title: 'Frozen Gravity',
    canonicalFilename: 'WrestlingVsDavidson-4.jpeg',
    image: img02,
    width: 4875,
    height: 2740,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'still',
    revealDirection: 'horizontal-slit',
    objectPosition: '46% 48%',
    alt: 'Wrestler in a bright orange singlet suspended horizontally mid-air above an opponent planted on hands with one leg kicked vertically over an orange mat.',
    curatorialNote:
      'High-speed freeze arrests the exact millisecond both wrestlers leave ordinary balance above the orange mat.',
  },
  {
    id: 'plate-03',
    plateNumber: '03 / 14',
    index: 3,
    studyId: 'study-01',
    studyLabel: 'Study 01: Suspension vs. Blur',
    title: 'Before the Whistle',
    canonicalFilename: 'WrestlingVsDavidson-6.jpeg',
    image: img03,
    width: 6192,
    height: 3480,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'threshold',
    revealDirection: 'vertical-slit',
    isStudyAnchor: true,
    objectPosition: '50% 35%',
    alt: 'Close portrait of a wrestler in an orange singlet adjusting white headgear straps with glistening sweat, framed symmetrically between two dark-clad coaches.',
    curatorialNote:
      'Framed between dark foreground silhouettes, adjusting headgear straps becomes a quiet threshold before exertion.',
  },
  {
    id: 'plate-04',
    plateNumber: '04 / 14',
    index: 4,
    studyId: 'study-01',
    studyLabel: 'Study 01: Suspension vs. Blur',
    title: 'Verdict in Monochrome',
    canonicalFilename: 'WrestlingVsDavidson-9.jpeg',
    image: img04,
    width: 6192,
    height: 3480,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'monochrome',
    pole: 'still',
    revealDirection: 'horizontal-slit',
    objectPosition: '45% 32%',
    alt: 'Black-and-white photograph from behind of a referee raising the victorious wrestler arm holding headgear aloft, revealing a mandala shoulder tattoo.',
    curatorialNote:
      'Monochrome settles the wrestling suite into quiet form: raised wrist, gripped headgear, and shoulder ink.',
  },
  {
    id: 'plate-05',
    plateNumber: '05 / 14',
    index: 5,
    studyId: 'study-02',
    studyLabel: 'Study 02: Below vs. Above',
    title: 'Submerged Line',
    canonicalFilename: 'portfolio-23.jpg',
    image: img05,
    width: 2048,
    height: 1356,
    aspectRatio: 1.51,
    aspectFamily: '3:2',
    tone: 'monochrome',
    pole: 'still',
    revealDirection: 'vertical-slit',
    isStudyAnchor: true,
    objectPosition: '50% 50%',
    alt: 'Overhead black-and-white study of a female swimmer gliding submerged in streamline between rhythmic lane lines and dark geometric T-tile markings.',
    curatorialNote:
      'Seen from above, the swimmer becomes a single taut streamline suspended inside lane floats and dark tile geometry.',
  },
  {
    id: 'plate-06',
    plateNumber: '06 / 14',
    index: 6,
    studyId: 'study-02',
    studyLabel: 'Study 02: Below vs. Above',
    title: 'Turquoise Arch',
    canonicalFilename: 'edited-new-3.jpg',
    image: img06,
    width: 1536,
    height: 869,
    aspectRatio: 1.768,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'motion',
    revealDirection: 'horizontal-slit',
    objectPosition: '50% 45%',
    maxDisplayWidth: 1536,
    alt: 'Swimmer arching backward over vivid turquoise pool water during a backstroke start, sliced horizontally by an orange lane line with splash droplets frozen above.',
    curatorialNote:
      'An orange lane divider bisects the frame beneath the backstroke arc, holding water spray frozen before impact.',
  },
  {
    id: 'plate-07',
    plateNumber: '07 / 14',
    index: 7,
    studyId: 'study-03',
    studyLabel: 'Study 03: Gravity and Apex',
    title: 'Opening Tip',
    canonicalFilename: 'D3DE46B6-2717-4830-B198-69E09377E3C4.jpeg',
    image: img07,
    width: 2907,
    height: 4389,
    aspectRatio: 0.662,
    aspectFamily: '2:3',
    tone: 'color',
    pole: 'still',
    revealDirection: 'vertical-slit',
    isStudyAnchor: true,
    objectPosition: '50% 25%',
    alt: 'Low-angle vertical basketball photograph of two players reaching skyward in white and navy jerseys as their fingertips meet the orange basketball at the top of the frame.',
    curatorialNote:
      'Preserved in full 2:3 vertical scale, two arms converge from the dark floor toward an orange sphere at the top edge.',
  },
  {
    id: 'plate-08',
    plateNumber: '08 / 14',
    index: 8,
    studyId: 'study-03',
    studyLabel: 'Study 03: Gravity and Apex',
    title: 'Locked Box-Out',
    canonicalFilename: 'DSC00469.jpeg',
    image: img08,
    width: 4078,
    height: 2292,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'threshold',
    revealDirection: 'horizontal-slit',
    objectPosition: '48% 35%',
    alt: 'Tight horizontal basketball action frame of an orange-jersey player and a royal-blue opponent locked arm-in-arm in a rebound battle with blurred foreground player.',
    curatorialNote:
      'Orange and royal blue lock into static torque as both players track a rebound outside the frame.',
  },
  {
    id: 'plate-09',
    plateNumber: '09 / 14',
    index: 9,
    studyId: 'study-03',
    studyLabel: 'Study 03: Gravity and Apex',
    title: 'At the Crossbar',
    canonicalFilename: 'DSC00332.jpg',
    image: img09,
    width: 6192,
    height: 3480,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'motion',
    revealDirection: 'horizontal-slit',
    objectPosition: '50% 38%',
    alt: 'Wide night soccer photograph of white-jersey #27 leaping above defenders in blue inside the penalty box to meet a spinning ball in front of the goal net.',
    curatorialNote:
      'One vertical leap rises clear of clustered defenders while every gaze in the six-yard box turns upward.',
  },
  {
    id: 'plate-10',
    plateNumber: '10 / 14',
    index: 10,
    studyId: 'study-04',
    studyLabel: 'Study 04: Silence and Eruption',
    title: 'Golden Huddle',
    canonicalFilename: 'DSC00093.jpg',
    image: img10,
    width: 4831,
    height: 2715,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'still',
    revealDirection: 'horizontal-slit',
    isStudyAnchor: true,
    objectPosition: '50% 48%',
    alt: 'Women soccer players in white kits with orange numbers kneeling in a tight circle on grass illuminated by low golden-hour sunlight against dark trees.',
    curatorialNote:
      'Low golden light rakes across the turf in front of evening shadow, gathering the team into a quiet ring.',
  },
  {
    id: 'plate-11',
    plateNumber: '11 / 14',
    index: 11,
    studyId: 'study-04',
    studyLabel: 'Study 04: Silence and Eruption',
    title: 'One-on-One',
    canonicalFilename: 'DSC00225.jpg',
    image: img11,
    width: 3483,
    height: 1958,
    aspectRatio: 1.779,
    aspectFamily: '16:9',
    tone: 'color',
    pole: 'motion',
    revealDirection: 'vertical-slit',
    objectPosition: '50% 42%',
    alt: 'Night soccer duel showing white #18 driving forward with the ball at her pink cleats while blue #8 crouches low in a defensive stance on green turf.',
    curatorialNote:
      'Forward stride meets defensive crouch across open turf moments before acceleration.',
  },
  {
    id: 'plate-12',
    plateNumber: '12 / 14',
    index: 12,
    studyId: 'study-04',
    studyLabel: 'Study 04: Silence and Eruption',
    title: 'Night Release (Monochrome)',
    canonicalFilename: '32EF2805-92FA-4A36-9E8F-61F6266892AE.jpeg',
    image: img12,
    width: 2048,
    height: 1356,
    aspectRatio: 1.51,
    aspectFamily: '3:2',
    tone: 'monochrome',
    pole: 'still',
    revealDirection: 'vertical-slit',
    objectPosition: '50% 38%',
    alt: 'High-contrast black-and-white night photograph of two soccer teammates in white kits celebrating with arms raised wide against a pitch-black stadium backdrop.',
    curatorialNote:
      'Four raised arms carve sharp white gestures out of darkness, holding unguarded celebration.',
  },
  {
    id: 'plate-13',
    plateNumber: '13 / 14',
    index: 13,
    studyId: 'study-04',
    studyLabel: 'Study 04: Silence and Eruption',
    title: 'Collective Stride (Color)',
    canonicalFilename: '791623F1-A042-4243-B143-842229B06D79.jpeg',
    image: img13,
    width: 1536,
    height: 1017,
    aspectRatio: 1.51,
    aspectFamily: '3:2',
    tone: 'color',
    pole: 'motion',
    revealDirection: 'vertical-slit',
    objectPosition: '50% 40%',
    maxDisplayWidth: 1536,
    alt: 'Group of soccer players in bright orange jerseys and white shorts striding and laughing together under stadium lights at night.',
    curatorialNote:
      'Saturated orange jerseys sweep across the frame as a moving chorus under night floodlights.',
  },
  {
    id: 'plate-14',
    plateNumber: '14 / 14',
    index: 14,
    studyId: 'finale',
    studyLabel: 'Finale: The Vessel',
    title: 'Interior Motion',
    canonicalFilename: 'DSC_1407-2 copy (1).jpeg',
    image: img14,
    width: 2955,
    height: 4462,
    aspectRatio: 0.662,
    aspectFamily: '2:3',
    tone: 'monochrome',
    pole: 'threshold',
    revealDirection: 'vertical-slit',
    isStudyAnchor: true,
    objectPosition: '50% 30%',
    alt: 'Monochrome double-exposure portrait isolated on pure white background: an outer contemplative silhouette of a basketball player contains an interior layup at the rim and cheering crowd.',
    curatorialNote:
      'A still outer profile holds the memory of motion inside its silhouette on an open white field.',
  },
];

export const COMPARATOR_PLATES = {
  motion: PLATES[0],
  still: PLATES[1],
};
