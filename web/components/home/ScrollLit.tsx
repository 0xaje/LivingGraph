'use client';
import {useRef} from 'react';
import {motion, useScroll, useTransform, type MotionValue} from 'motion/react';

function Word({word, progress, range}: {word: string; progress: MotionValue<number>; range: [number, number]}) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return <motion.span style={{opacity}}>{word} </motion.span>;
}

/** Words brighten from 14% to 100% as the paragraph crosses the viewport. */
export function ScrollLit({lead, rest}: {lead: string; rest: string}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const {scrollYProgress} = useScroll({target: ref, offset: ['start .85', 'end .45']});
  const words = (lead + ' ' + rest).split(' ');
  const leadCount = lead.split(' ').length;
  return (
    <p ref={ref} className="scroll-lit serif text-[30px] sm:text-[42px] lg:text-[54px] leading-[1.12] tracking-[-0.025em] max-w-[1080px] font-[450]">
      <span className="sr-only">{lead} {rest}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i} className={i < leadCount ? 'text-ink' : 'text-ink-2'}>
            <Word word={w} progress={scrollYProgress} range={[i / words.length, Math.min(1, (i + 2) / words.length)]} />
          </span>
        ))}
      </span>
    </p>
  );
}
