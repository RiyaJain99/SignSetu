import type { SignEntry } from '../data/catalog';
import ReferencePlayer from './ReferencePlayer';
import HandShapeVisual from './HandShapeVisual';

/** Illustration if the sign has a hand-made lesson, otherwise the animated reference skeleton. */
export default function SignVisual({ sign, still = false, preferGuide = false, className = '' }: { sign: SignEntry; still?: boolean; preferGuide?: boolean; className?: string }) {
  if (sign.kind === 'static') return <HandShapeVisual sign={sign} className={className} />;
  if (sign.lesson && !(preferGuide && sign.hasReference)) {
    return <img src={sign.lesson.img} alt={`${sign.en} in Indian Sign Language`} className={`w-full h-full object-cover ${className}`} />;
  }
  return <ReferencePlayer id={sign.id} still={still} className={`w-full h-full bg-paper-parchment ${className}`} />;
}
