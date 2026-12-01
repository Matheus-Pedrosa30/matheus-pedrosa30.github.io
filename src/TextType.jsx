import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import './TextType.css';

// React Bits TextType (JavaScript + CSS), with a pause control for this portfolio.
// https://reactbits.dev/text-animations/text-type
const NEIGHBORS = {
  a: 'qwsz', b: 'vghn', c: 'xdfv', d: 'serfcx', e: 'wsdr', f: 'drtgvc',
  g: 'ftyhbv', h: 'gyujnb', i: 'ujko', j: 'huikmn', k: 'jiolm', l: 'kop',
  m: 'njk', n: 'bhjm', o: 'iklp', p: 'ol', q: 'wa', r: 'edft', s: 'awedxz',
  t: 'rfgy', u: 'yhji', v: 'cfgb', w: 'qase', x: 'zsdc', y: 'tghu', z: 'asx',
  0: '9p', 1: '2q', 2: '13w', 3: '24e', 4: '35r', 5: '46t',
  6: '57y', 7: '68u', 8: '79i', 9: '80o'
};

const EFFECTS = {
  fade: {
    keyframes: [{ opacity: 0 }, { opacity: 1 }],
    options: { duration: 360, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' }
  },
  blur: {
    keyframes: [
      { opacity: 0, filter: 'blur(0.3em)' },
      { opacity: 1, filter: 'blur(0em)' }
    ],
    options: { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  },
  rise: {
    keyframes: [
      { opacity: 0, top: '0.6em' },
      { opacity: 1, top: '0em' }
    ],
    options: { duration: 480, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' }
  }
};

const motionQuery = '(prefers-reduced-motion: reduce)';

function graphemes(value) {
  if (typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(value), part => part.segment);
  }
  return Array.from(value);
}

function typoFor(char) {
  const keys = NEIGHBORS[char.toLowerCase()];
  if (!keys) return null;
  const pick = keys[Math.floor(Math.random() * keys.length)];
  return char === char.toLowerCase() ? pick : pick.toUpperCase();
}

export default function TextType({
  text,
  as: Component = 'div',
  typingSpeed = 50,
  initialDelay = 0,
  pauseDuration = 2000,
  deletingSpeed = 30,
  deleteMode = 'backspace',
  loop = true,
  paused = false,
  className = '',
  showCursor = true,
  hideCursorWhileTyping = false,
  cursorStyle = 'character',
  cursorCharacter = '|',
  cursorColor = 'currentColor',
  cursorClassName = '',
  cursorBlinkDuration = 0.5,
  cursorGlide = true,
  typeEffect = 'none',
  mistakes = 0,
  prefix = '',
  prefixColor = 'currentColor',
  textColors = [],
  variableSpeed,
  onSentenceComplete,
  startOnVisible = false,
  reverseMode = false,
  ...props
}) {
  const [textIndex, setTextIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [selected, setSelected] = useState(0);
  const [typo, setTypo] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isVisible, setIsVisible] = useState(!startOnVisible);
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia(motionQuery).matches);
  const containerRef = useRef(null);
  const caretRef = useRef(null);
  const cursorRef = useRef(null);
  const blinkRef = useRef(null);
  const blinkTimeline = useRef(null);
  const blinkResume = useRef(null);
  const caretPosition = useRef(null);
  const placeCursor = useRef(() => {});
  const lastTypo = useRef(-1);
  const onSentenceCompleteRef = useRef(onSentenceComplete);

  const textKey = Array.isArray(text) ? text.join('\u0000') : String(text ?? '');
  const textArray = useMemo(() => textKey.split('\u0000'), [textKey]);
  const index = textIndex % textArray.length;
  const chars = useMemo(() => graphemes(textArray[index]), [textArray, index]);
  const total = chars.length;
  const shown = reduceMotion ? total : Math.min(count, total);
  const minSpeed = variableSpeed?.min ?? typingSpeed;
  const maxSpeed = variableSpeed?.max ?? typingSpeed;
  const glideTime = Math.min(0.18, Math.max(0.06, (minSpeed + maxSpeed) * 0.0008));
  const cursorVisible = showCursor && !reduceMotion;

  useEffect(() => {
    onSentenceCompleteRef.current = onSentenceComplete;
  }, [onSentenceComplete]);

  useEffect(() => {
    const query = window.matchMedia(motionQuery);
    const update = () => setReduceMotion(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!startOnVisible || !container) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsVisible(true);
      observer.disconnect();
    }, { threshold: 0.1 });

    observer.observe(container);
    return () => observer.disconnect();
  }, [startOnVisible]);

  useEffect(() => {
    const blink = blinkRef.current;
    if (!cursorVisible || !blink) return;
    gsap.set(blink, { opacity: 1 });
    if (paused || cursorBlinkDuration <= 0) return;

    const hold = cursorBlinkDuration * 0.7;
    const fade = cursorBlinkDuration * 0.45;
    const timeline = gsap.timeline({ repeat: -1 });
    timeline
      .to(blink, { opacity: 0, duration: fade, ease: 'sine.inOut' }, hold)
      .to(blink, { opacity: 1, duration: fade, ease: 'sine.inOut' }, hold + fade + cursorBlinkDuration * 0.4);
    blinkTimeline.current = timeline;

    return () => {
      timeline.kill();
      blinkResume.current?.kill();
      gsap.killTweensOf(blink);
      blinkTimeline.current = null;
    };
  }, [cursorVisible, cursorBlinkDuration, paused]);

  useLayoutEffect(() => {
    caretPosition.current = null;
    const cursor = cursorRef.current;
    return () => {
      if (cursor) gsap.killTweensOf(cursor);
    };
  }, [cursorVisible]);

  useLayoutEffect(() => {
    placeCursor.current = instant => {
      const caret = caretRef.current;
      const cursor = cursorRef.current;
      if (!caret || !cursor) return;

      const x = caret.offsetLeft;
      const y = caret.offsetTop;
      const last = caretPosition.current;
      if (last && Math.abs(last.x - x) < 0.5 && Math.abs(last.y - y) < 0.5) return;
      caretPosition.current = { x, y };

      if (instant || !last || !cursorGlide || paused || Math.abs(last.y - y) > 1) {
        gsap.killTweensOf(cursor);
        gsap.set(cursor, { x, y });
      } else {
        gsap.to(cursor, { x, y, duration: glideTime, ease: 'power3.out', overwrite: true });
      }

      const timeline = blinkTimeline.current;
      const blink = blinkRef.current;
      if (instant || !timeline || !blink) return;
      timeline.pause();
      blinkResume.current?.kill();
      gsap.to(blink, { opacity: 1, duration: 0.12, ease: 'power1.out' });
      blinkResume.current = gsap.delayedCall(0.12, () => timeline.restart());
    };
    placeCursor.current(false);
  });

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => placeCursor.current(true));
    observer.observe(node);
    return () => observer.disconnect();
  }, [Component]);

  useEffect(() => {
    if (!isVisible || paused || reduceMotion) return;

    let timeout;
    const wait = (ms, next) => { timeout = setTimeout(next, ms); };
    const speed = () => minSpeed + Math.random() * (maxSpeed - minSpeed);

    if (!isDeleting) {
      if (typo) {
        if (!typo.fixing) {
          if (typo.tail.length < typo.plan.length) {
            wait(speed(), () => setTypo({ ...typo, tail: typo.plan.slice(0, typo.tail.length + 1) }));
          } else {
            wait(260 + Math.random() * 320, () => setTypo({ ...typo, fixing: true }));
          }
        } else if (typo.tail.length) {
          wait(Math.max(45, deletingSpeed), () => setTypo({ ...typo, tail: typo.tail.slice(0, -1) }));
        } else {
          wait(90 + Math.random() * 140, () => setTypo(null));
        }
      } else if (shown < total) {
        const lead = shown === 0 ? initialDelay : 0;
        const next = reverseMode ? total - shown - 1 : shown;
        const wrong = mistakes > 0 && shown > 0 && lastTypo.current !== next ? typoFor(chars[next]) : null;

        if (wrong && Math.random() < Math.min(1, mistakes) * 0.16) {
          lastTypo.current = next;
          const plan = [wrong];
          const follow = chars[reverseMode ? next - 1 : next + 1];
          if (follow?.trim() && Math.random() < 0.4) plan.push(follow);
          wait(lead + speed(), () => setTypo({ plan, tail: [wrong], fixing: false }));
        } else {
          wait(lead + speed(), () => setCount(shown + 1));
        }
      } else if (loop || index < textArray.length - 1) {
        wait(pauseDuration, () => setIsDeleting(true));
      }
    } else if (shown > 0) {
      if (deleteMode === 'select') {
        if (selected < shown) {
          wait(deletingSpeed, () => setSelected(selected + 1));
        } else {
          wait(Math.max(160, deletingSpeed * 8), () => {
            setSelected(0);
            setCount(0);
          });
        }
      } else {
        wait(deletingSpeed, () => setCount(shown - 1));
      }
    } else {
      onSentenceCompleteRef.current?.(textArray[index], index);
      lastTypo.current = -1;
      setSelected(0);
      setIsDeleting(false);
      setTextIndex((index + 1) % textArray.length);
    }

    return () => clearTimeout(timeout);
  }, [
    isVisible, paused, reduceMotion, isDeleting, shown, total, chars, selected, typo,
    index, textArray, loop, deletingSpeed, deleteMode, pauseDuration, initialDelay,
    minSpeed, maxSpeed, mistakes, reverseMode
  ]);

  const animateChar = useCallback(node => {
    const effect = EFFECTS[typeEffect];
    if (!node || !effect || reduceMotion || paused || typeof node.animate !== 'function') return;
    const animation = node.animate(effect.keyframes, effect.options);
    return () => animation.cancel();
  }, [typeEffect, reduceMotion, paused]);

  const start = reverseMode ? total - shown : 0;
  const marked = reduceMotion ? 0 : Math.min(selected, shown);
  const correct = chars.slice(start, start + shown).map((char, i) => {
    const isMarked = reverseMode ? i < marked : i >= shown - marked;
    return (
      <span
        key={start + i}
        ref={animateChar}
        className={isMarked ? 'text-type__char text-type__char--selected' : 'text-type__char'}
      >
        {char}
      </span>
    );
  });
  const mistyped = (reduceMotion ? [] : typo?.tail ?? []).map((char, i) => (
    <span key={`typo-${i}`} ref={animateChar} className="text-type__char">{char}</span>
  ));
  if (reverseMode) mistyped.reverse();

  const caret = <span ref={caretRef} className="text-type__caret">{'\u200B'}</span>;
  const color = textColors.length ? textColors[index % textColors.length] : 'inherit';
  const typing = shown < total || isDeleting || typo !== null;
  const hideCursor = hideCursorWhileTyping && typing;

  return (
    <Component ref={containerRef} className={`text-type ${className}`} {...props}>
      <span className="text-type__sr">{textArray.map(sentence => prefix + sentence).join(' ')}</span>
      <span className="text-type__content" aria-hidden="true">
        {prefix && <span style={{ color: prefixColor }}>{prefix}</span>}
        {reverseMode && caret}
        <span style={{ color }}>{reverseMode ? [...mistyped, ...correct] : [...correct, ...mistyped]}</span>
        {!reverseMode && caret}
      </span>
      {cursorVisible && (
        <span
          ref={cursorRef}
          aria-hidden="true"
          className={`text-type__cursor text-type__cursor--${cursorStyle} ${hideCursor ? 'text-type__cursor--hidden' : ''} ${cursorClassName}`}
          style={{ color: cursorColor }}
        >
          <span ref={blinkRef} className="text-type__blink">
            {cursorStyle === 'character' ? cursorCharacter : <span className="text-type__shape" />}
          </span>
        </span>
      )}
    </Component>
  );
}
