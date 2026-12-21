'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface PreviewFrameProps {
  title: string;
  width: number;
  cssVars: CSSProperties;
  children: ReactNode;
  onHeightChange?: (height: number) => void;
}

/**
 * Same-origin portal iframe so Tailwind responsive breakpoints (sm/md/lg/xl)
 * evaluate against the TRUE preview viewport width (390px / 768px / 1280px)
 * while still supporting instant live React updates and click-to-select.
 */
export function PreviewFrame({
  title,
  width,
  cssVars,
  children,
  onHeightChange,
}: PreviewFrameProps) {
  const [iframeEl, setIframeEl] = useState<HTMLIFrameElement | null>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);
  const [frameHeight, setFrameHeight] = useState(720);

  useEffect(() => {
    if (!iframeEl) return;
    const doc = iframeEl.contentDocument;
    if (!doc) return;

    // Copy document-level font variables and base styles from parent
    doc.documentElement.className = document.documentElement.className;
    doc.body.className = 'font-sans antialiased bg-white text-slate-900 m-0 p-0 overflow-hidden';

    // Clone all stylesheets (Tailwind CSS + Next font CSS) into the iframe head
    const head = doc.head;
    head.innerHTML = '';
    const parentNodes = document.head.querySelectorAll('link[rel="stylesheet"], style');
    parentNodes.forEach((node) => {
      head.appendChild(node.cloneNode(true));
    });

    // Dedicated root container inside iframe body
    let root = doc.getElementById('autoweb-preview-root');
    if (!root) {
      root = doc.createElement('div');
      root.id = 'autoweb-preview-root';
      doc.body.appendChild(root);
    }

    // Apply tenant CSS variables on the root wrapper
    Object.entries(cssVars).forEach(([key, value]) => {
      if (value !== undefined) {
        root!.style.setProperty(key, String(value));
      }
    });

    setMountNode(root);
  }, [iframeEl, cssVars]);

  // Keep tenant CSS variables in sync when theme updates
  useEffect(() => {
    if (!mountNode) return;
    Object.entries(cssVars).forEach(([key, value]) => {
      if (value !== undefined) {
        mountNode.style.setProperty(key, String(value));
      }
    });
  }, [mountNode, cssVars]);

  // Measure real rendered content height inside the iframe viewport
  useEffect(() => {
    if (!mountNode) return;
    const updateHeight = () => {
      const next = Math.max(200, Math.ceil(mountNode.scrollHeight));
      setFrameHeight(next);
      onHeightChange?.(next);
    };
    updateHeight();

    const ro = new ResizeObserver(updateHeight);
    ro.observe(mountNode);
    const timer = window.setTimeout(updateHeight, 150);
    return () => {
      ro.disconnect();
      window.clearTimeout(timer);
    };
  }, [mountNode, width, children, onHeightChange]);

  return (
    <>
      <iframe
        ref={setIframeEl}
        title={title}
        style={{
          width: `${width}px`,
          height: `${frameHeight}px`,
          border: 0,
          display: 'block',
          background: '#ffffff',
        }}
      />
      {mountNode ? createPortal(children, mountNode) : null}
    </>
  );
}
