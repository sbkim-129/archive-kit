"use client";

/**
 * "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node." 안전망.
 *
 * React는 자기가 그린 화면 조각을 자기만 바꾼다고 믿는다. 그런데 브라우저 번역·확장 프로그램·외부 스크립트
 * (유튜브 플레이어 등)가 그 조각을 몰래 옮기거나 지우면, React가 나중에 그걸 지우려다 위 오류로 화면 전체가
 * 깨진다(고슴도치 오류 화면). React 이슈 #11538에서 권하는 우회법대로, "이미 다른 곳으로 옮겨진 조각"이면
 * 오류를 내는 대신 조용히 처리한다. 정상적인 경우에는 원래 동작 그대로다.
 *
 * 모듈을 불러오는 순간(React가 화면을 붙이기 전) 한 번만 적용된다.
 */
if (typeof window !== "undefined" && typeof Node === "function") {
  const w = window as Window & { __paDomGuard?: boolean };
  if (!w.__paDomGuard) {
    w.__paDomGuard = true;

    const originalRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
      if (child.parentNode !== this) {
        console.warn("[DomGuard] removeChild: 이미 다른 곳으로 옮겨진 요소라 그쪽에서 지움", child);
        // 번역 등이 한 겹 감싼 경우(아직 이 요소 안에 있음)는 실제 부모에서 지운다. 아예 밖이면 그대로 둔다.
        if (child.parentNode && this.contains(child)) return originalRemoveChild.call(child.parentNode, child) as T;
        return child;
      }
      return originalRemoveChild.call(this, child) as T;
    } as typeof Node.prototype.removeChild;

    const originalInsertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function <T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
      if (referenceNode && referenceNode.parentNode !== this) {
        console.warn("[DomGuard] insertBefore: 기준 요소가 옮겨져서 맨 끝에 붙임", referenceNode);
        return originalInsertBefore.call(this, newNode, null) as T;
      }
      return originalInsertBefore.call(this, newNode, referenceNode) as T;
    } as typeof Node.prototype.insertBefore;
  }
}

export function DomGuard() {
  return null;
}
