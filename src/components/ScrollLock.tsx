"use client";
import { useEffect } from "react";

const MODAL = ".fixed.inset-0.bg-black\\/50";

/** Trava a rolagem da página enquanto houver um popup aberto (inclusive no iOS). */
export default function ScrollLock() {
  useEffect(() => {
    let locked = false;
    let y = 0;
    const lock = () => {
      y = window.scrollY;
      const b = document.body.style;
      b.position = "fixed"; b.top = `-${y}px`; b.left = "0"; b.right = "0"; b.width = "100%";
      document.documentElement.style.overscrollBehavior = "none";
      locked = true;
    };
    const unlock = () => {
      const b = document.body.style;
      b.position = ""; b.top = ""; b.left = ""; b.right = ""; b.width = "";
      document.documentElement.style.overscrollBehavior = "";
      window.scrollTo(0, y);
      locked = false;
    };
    const check = () => {
      const open = !!document.querySelector(MODAL);
      if (open && !locked) lock();
      else if (!open && locked) unlock();
    };
    const mo = new MutationObserver(check);
    mo.observe(document.body, { childList: true, subtree: true });
    check();
    return () => { mo.disconnect(); if (locked) unlock(); };
  }, []);
  return null;
}
