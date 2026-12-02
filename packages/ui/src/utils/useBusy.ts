import { useLayoutEffect, type RefObject } from 'react';

// React Aria's buttons don't pass aria-busy through, so it is set on the element here: the button
// tells screen readers it is loading while its Spinner is hidden.
export function useBusy(ref: RefObject<HTMLElement | null>, isLoading: boolean) {
  useLayoutEffect(() => {
    if (isLoading) ref.current?.setAttribute('aria-busy', 'true');
    else ref.current?.removeAttribute('aria-busy');
  }, [ref, isLoading]);
}
