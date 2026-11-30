import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import crown from './fighter-fortress/crown.png';
import plinth from './fighter-fortress/plinth.png';
import pennants from './fighter-fortress/pennants.png';
import courseA from './fighter-fortress/course-a.png';
import courseB from './fighter-fortress/course-b.png';
import halfCourse from './fighter-fortress/half-course.png';
import styles from './cards.module.css';

const spriteWidth = 1024;
const crownHeight = 155;
const plinthHeight = 73;
const halfCourseHeight = 22;
const minimumHalfCourses = 5;

export function FighterRulesPanel({ children, compact, ornament }: {
  children: ReactNode;
  compact: boolean;
  ornament: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [halfCourses, setHalfCourses] = useState(minimumHalfCourses);

  useLayoutEffect(() => {
    if (!panel.current || !copy.current) return;
    const box = panel.current;
    const text = copy.current;
    const fitCourses = () => {
      const { width, paddingTop, paddingBottom } = getComputedStyle(box);
      const scale = Number.parseFloat(width) / spriteWidth;
      if (scale <= 0) return;
      const requiredHeight = text.offsetHeight + Number.parseFloat(paddingTop) + Number.parseFloat(paddingBottom);
      const bodyHeight = requiredHeight / scale - crownHeight - plinthHeight;
      setHalfCourses(Math.max(minimumHalfCourses, Math.ceil(bodyHeight / halfCourseHeight)));
    };
    const observer = new ResizeObserver(fitCourses);
    observer.observe(text);
    fitCourses();
    return () => observer.disconnect();
  }, []);

  const fullCourses = Math.floor(halfCourses / 2);
  const halfNeeded = halfCourses % 2 !== 0;
  const height = crownHeight + plinthHeight + halfCourses * halfCourseHeight;
  const sizing = { '--fortress-height': `${100 * height / spriteWidth}cqi` } as CSSProperties;

  return <div ref={panel} className={styles.fullArtCopy} data-compact-rules={compact} style={sizing}>
    <div className={styles.fortressTiles} data-half-courses={halfCourses} aria-hidden="true">
      <img className={styles.fortressCrown} src={crown} width={spriteWidth} height={crownHeight} alt="" />
      {Array.from({ length: fullCourses }, (_, index) => <img key={index}
        src={index % 2 === 0 ? courseA : courseB} width={spriteWidth} height={halfCourseHeight * 2} alt="" />)}
      {halfNeeded && <img src={halfCourse} width={spriteWidth} height={halfCourseHeight} alt="" />}
      <img className={styles.fortressPlinth} src={plinth} width={spriteWidth} height={plinthHeight} alt="" />
      <img className={styles.fortressPennants} src={pennants} width={spriteWidth} height={180} alt="" />
    </div>
    <div ref={copy} className={styles.fortressText}>{children}</div>
    {ornament}
  </div>;
}
