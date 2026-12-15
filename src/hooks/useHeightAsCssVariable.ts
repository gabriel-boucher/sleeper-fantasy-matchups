import { useEffect, useState } from 'react';

export function useHeightAsCssVariable<T extends HTMLElement>(variableName: string): (element: T | null) => void {
  const [element, setElement] = useState<T | null>(null);

  useEffect(() => {
    if (!element) return;
    const rootStyle = document.documentElement.style;
    const publishHeight = () => rootStyle.setProperty(variableName, `${element.offsetHeight}px`);
    const observer = new ResizeObserver(publishHeight);
    observer.observe(element);
    return () => {
      observer.disconnect();
      rootStyle.removeProperty(variableName);
    };
  }, [element, variableName]);

  return setElement;
}
