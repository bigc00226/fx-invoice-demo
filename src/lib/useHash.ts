"use client";

import { useSyncExternalStore } from "react";

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  window.addEventListener("popstate", cb);
  // 別のページからリンクで来たとき、URL の更新が描画より後になることがあるので一度読み直す
  const t = window.setTimeout(cb, 0);
  return () => {
    window.removeEventListener("hashchange", cb);
    window.removeEventListener("popstate", cb);
    window.clearTimeout(t);
  };
}

const getHash = () => decodeURIComponent(window.location.hash.slice(1));
const getServerHash = () => "";

/** URL の # 以降（例：/sheet#T3 → "T3"） */
export function useHash(): string {
  return useSyncExternalStore(subscribeHash, getHash, getServerHash);
}

export function setHash(id: string) {
  window.history.replaceState(window.history.state, "", `#${id}`);
  window.dispatchEvent(new Event("hashchange"));
}
