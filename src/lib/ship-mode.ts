// The price table's "Price + shipping" / "Item price" choice (Reddit feedback, 2026-12-21: sort by known delivered cost, keep item-only
// sorting), remembered in localStorage: a per-visitor convenience nothing on the server reads, so pages stay one cached copy. The server
// renders "total" (the default, as DexCompare and MTG Compare do); a visitor who picked "price" gets it after hydration.
"use client";
import { useSyncExternalStore } from "react";
import type { ShipMode } from "./price-rows";

const KEY = "ship-mode1";
const EVENT = "ship-mode";
let memo: ShipMode | null = null;

function read(): ShipMode {
  if (memo) return memo;
  try {
    return window.localStorage.getItem(KEY) === "price" ? "price" : "total";
  } catch {
    return "total";
  }
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function setShipMode(mode: ShipMode): void {
  memo = mode;
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // a private window: the choice lasts until the page is left
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useShipMode(): ShipMode {
  return useSyncExternalStore(subscribe, read, () => "total");
}
