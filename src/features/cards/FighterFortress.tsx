import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import crown from './fighter-fortress/crown.png';
import plinth from './fighter-fortress/plinth.png';
import pennants from './fighter-fortress/pennants.png';
import courseA from './fighter-fortress/course-a.png';
import courseB from './fighter-fortress/course-b.png';
import halfCourse from './fighter-fortress/half-course.png';
import styles from './fighter-fortress.module.css';

const spriteWidth = 1024;
const crownHeight = 155;
const plinthHeight = 73;
const halfCourseHeight = 22;
const minimumHalfCourses = 5;
const ornamentOverhang = 110;

export function FighterFortress() {
  const edgeFilterId = `fighter-fortress-edge-${useId().replaceAll(':', '')}`;
  const tiles = useRef<HTMLDivElement>(null);
  const [halfCourses, setHalfCourses] = useState(minimumHalfCourses);

  useLayoutEffect(() => {
    const skin = tiles.current;
    const box = skin?.parentElement;
    if (!skin || !box) return;
    const fitCourses = () => {
      const scale = skin.clientWidth / spriteWidth;
      if (scale <= 0) return;
      const bodyHeight = box.offsetHeight / scale + ornamentOverhang - crownHeight - plinthHeight;
      setHalfCourses(Math.max(minimumHalfCourses, Math.ceil(bodyHeight / halfCourseHeight)));
    };
    const observer = new ResizeObserver(fitCourses);
    observer.observe(box);
    fitCourses();
    return () => observer.disconnect();
  }, []);

  const fullCourses = Math.floor(halfCourses / 2);
  const halfNeeded = halfCourses % 2 !== 0;
  const edgeFilterStyle = { '--fortress-edge-filter': `url(#${edgeFilterId})` } as CSSProperties;

  return <>
    <svg className={styles.filterBank} aria-hidden="true" focusable="false">
      <defs>
        <filter id={edgeFilterId} x="-2%" y="-2%" width="104%" height="104%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="erode" radius="1.1" result="trimmedAlpha" />
          <feGaussianBlur in="trimmedAlpha" stdDeviation=".3" result="softAlpha" />
          <feComposite in="SourceGraphic" in2="softAlpha" operator="in" />
        </filter>
      </defs>
    </svg>
    <div ref={tiles} className={styles.fortressTiles} style={edgeFilterStyle} data-half-courses={halfCourses} aria-hidden="true">
      <img className={styles.fortressCrown} src={crown} width={spriteWidth} height={crownHeight} alt="" />
      {Array.from({ length: fullCourses }, (_, index) => <img key={index}
        src={index % 2 === 0 ? courseA : courseB} width={spriteWidth} height={halfCourseHeight * 2} alt="" />)}
      {halfNeeded && <img src={halfCourse} width={spriteWidth} height={halfCourseHeight} alt="" />}
      <img className={styles.fortressPlinth} src={plinth} width={spriteWidth} height={plinthHeight} alt="" />
      <img className={styles.fortressPennants} src={pennants} width={spriteWidth} height={180} alt="" />
    </div>
  </>;
}
