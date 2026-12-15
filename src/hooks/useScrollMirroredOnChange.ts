import { RefObject, useCallback, useLayoutEffect, useRef } from 'react';

const SCROLL_START = 0;
const SCROLL_END = 1;

export interface MirroredScroll<T extends HTMLElement> {
  scrollRef: RefObject<T | null>;
  rememberScrollProgress: () => void;
}

function getMaxScrollLeft(element: HTMLElement): number {
  return element.scrollWidth - element.clientWidth;
}

export function useScrollMirroredOnChange<T extends HTMLElement>(mirrorKey: unknown): MirroredScroll<T> {
  const scrollRef = useRef<T>(null);
  const scrollProgress = useRef(SCROLL_START);
  const previousKey = useRef(mirrorKey);

  const rememberScrollProgress = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const maxScrollLeft = getMaxScrollLeft(element);
    scrollProgress.current = maxScrollLeft > 0 ? element.scrollLeft / maxScrollLeft : SCROLL_START;
  }, []);

  useLayoutEffect(() => {
    if (previousKey.current === mirrorKey) return;
    previousKey.current = mirrorKey;
    const element = scrollRef.current;
    if (!element) return;
    element.scrollLeft = (SCROLL_END - scrollProgress.current) * getMaxScrollLeft(element);
    rememberScrollProgress();
  }, [mirrorKey, rememberScrollProgress]);

  return { scrollRef, rememberScrollProgress };
}
