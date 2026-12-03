import { createContext, useContext } from 'react';

// Set by SegmentedControl, so its items take its size.
export const SegmentedControlSizeContext = createContext<'sm' | 'md'>('md');
export const useSegmentedControlSize = () => useContext(SegmentedControlSizeContext);
