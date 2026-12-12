"use client";

import { useCallback, useState } from "react";

interface HistoryState<T> {
  stack: T[];
  index: number;
  savedIndex: number;
}

/** 브라우저 메모리 안에서만 도는 되돌리기/다시하기. 저장 버튼을 눌러야 실제로 기록된다. (DEV-SPEC 5장) */
export function useHistory<T>(initial: T) {
  const [state, setState] = useState<HistoryState<T>>({ stack: [initial], index: 0, savedIndex: 0 });

  const current = state.stack[state.index];

  const set = useCallback((updater: T | ((prev: T) => T)) => {
    setState((s) => {
      const prevValue = s.stack[s.index];
      const next = typeof updater === "function" ? (updater as (p: T) => T)(prevValue) : updater;
      const truncated = [...s.stack.slice(0, s.index + 1), next];
      return { ...s, stack: truncated, index: truncated.length - 1 };
    });
  }, []);

  const undo = useCallback(() => setState((s) => ({ ...s, index: Math.max(0, s.index - 1) })), []);
  const redo = useCallback(
    () => setState((s) => ({ ...s, index: Math.min(s.stack.length - 1, s.index + 1) })),
    [],
  );
  const markSaved = useCallback(() => setState((s) => ({ ...s, savedIndex: s.index })), []);
  const resetTo = useCallback((value: T) => setState({ stack: [value], index: 0, savedIndex: 0 }), []);

  return {
    current,
    set,
    undo,
    redo,
    canUndo: state.index > 0,
    canRedo: state.index < state.stack.length - 1,
    dirtyCount: Math.abs(state.index - state.savedIndex),
    markSaved,
    resetTo,
  };
}
