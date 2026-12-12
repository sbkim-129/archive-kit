"use client";

import { Component, type ReactNode } from "react";

/**
 * 위젯 하나가 그리다 오류가 나도 페이지 전체가 오류 화면(고슴도치)으로 바뀌지 않게 그 위젯만 막는다.
 * 막힌 자리는 비워 두고(방문자에겐 안 보이게), 원인 파악용으로 콘솔에만 남긴다.
 */
export class ItemErrorBoundary extends Component<{ children: ReactNode; label: string }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`위젯을 그리지 못했어요(${this.props.label})`, error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
