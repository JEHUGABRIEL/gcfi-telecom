import React from 'react';

export default function BrushedTitle({ title, highlight = title }: { title: string; highlight?: string }) {
  const start = title.indexOf(highlight);
  if (!highlight || start === -1) return title;
  const end = start + highlight.length;

  return <>{title.slice(0, start)}<span className="title-brush">{highlight}</span>{title.slice(end)}</>;
}
