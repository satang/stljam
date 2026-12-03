import { t, formatNumber } from './i18n.mjs';
export const dimensionLabel = value => `${formatNumber(value)} mm`;
export const meshDistance = ({ a, b }) => Math.hypot(...a.map((value, index) => value - b[index]));

export function commentContext(target, measurement, partName, start, drawing, compact = false) {
  const namedPoint = (key, hit) => `${key}: ${partName(hit.partId)}${hit.surface === 'section' ? ` (${t('section fill')})` : ''}`;
  const items = [];
  if (compact && start) items.push(t('Select point B'));
  else if (start) items.push(`${t('Measure')} · ${t('Select point B')} · ${namedPoint('A', start)}`);
  if (measurement) {
    const { endpoints } = measurement;
    items.push([`${t('Measure')} · ${dimensionLabel(meshDistance(measurement))}`, !compact && endpoints && `${namedPoint('A', endpoints.a)} → ${namedPoint('B', endpoints.b)}`].filter(Boolean).join(' · '));
  }
  if (target.kind === 'parts') {
    items.push(compact ? t('Parts ({count})', { count: target.partIds.length }) : target.partIds.map(partName).join(', '));
  } else if (target.kind === 'group') {
    const ids = new Set(target.marks.flatMap(mark => mark.parts ? mark.parts.map(part => part.partId) : [mark.partId]));
    items.push([t('{count} marks', { count: target.marks.length }), !compact && [...ids].map(partName).join(', ')].filter(Boolean).join(' · '));
  } else if (target.parts) {
    items.push([target.kind === 'paint' ? t('Painted surface') : t('Region'), !compact && target.parts.map(({partId}) => partName(partId)).join(', ')].filter(Boolean).join(' · '));
  } else if (target.kind === 'point') {
    items.push([target.surface === 'section' ? t('Point on section') : t('Point'), !compact && partName(target.partId)].filter(Boolean).join(' · '));
  }
  if (drawing?.length) items.push([t(drawing.every(stroke => stroke.kind === 'arrow') ? '3D arrow' : drawing.some(stroke => stroke.planar) ? 'Planar sketch' : drawing.some(stroke => stroke.surface?.some(Boolean)) ? 'Surface drawing' : '2D drawing'), !compact && target.kind === 'part' && partName(target.partId)].filter(Boolean).join(' · '));
  return items.length ? items.join(' · ') : target.partId ? (compact ? t('Parts') : partName(target.partId)) : t('Entire assembly');
}

export function nextMarkHue(hues) {
  if (!hues.length) return 165;
  const sorted = [...new Set(hues)].sort((a, b) => a - b);
  let start = sorted[0], widest = 0;
  for (const [i, hue] of sorted.entries()) {
    const gap = (sorted[i + 1] ?? sorted[0] + 360) - hue;
    if (gap > widest) { start = hue; widest = gap; }
  }
  return Math.round(start + widest / 2) % 360;
}

export function markColor(hue = 165, back = false) {
  return back ? `hsl(${hue} 35% 43%)` : `hsl(${hue} 85% 69%)`;
}

export function drawMark(ctx, { point, region, regionBack, labelAt, label, hue }) {
  if (point) {
    ctx.beginPath();
    ctx.arc(...point, 7, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.fillStyle = markColor(hue);
    ctx.fill();
    ctx.strokeStyle = '#101a23';
    ctx.stroke();
  }
  if (region) drawMarkup(ctx, { region, regionBack, hue });
  const position = labelAt ?? point ?? region?.[0];
  if (!label || !position) return;
  const [x, y] = position;
  ctx.save();
  ctx.font = '700 13px system-ui';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#101a23';
  ctx.strokeText(label, x + 10, y - 5);
  ctx.fillStyle = '#eefcf7';
  ctx.fillText(label, x + 10, y - 5);
  ctx.restore();
}

export function drawMarkup(ctx, { ruler, region, regionBack, drag, hue = 165 }) {
  const point = (p, radius, color) => {
    ctx.beginPath();
    ctx.arc(...p, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  if (region || drag) {
    const corners = drag || region;
    const back = regionBack && !drag;
    ctx.beginPath();
    ctx.moveTo(...corners[0]);
    corners.slice(1).forEach(p => ctx.lineTo(...p));
    ctx.closePath();
    ctx.fillStyle = back ? `hsl(${hue} 35% 43% / .4)` : `hsl(${hue} 85% 69% / .18)`;
    ctx.fill();
    ctx.strokeStyle = '#101a23b3';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = markColor(hue, back);
    ctx.lineWidth = 2;
    ctx.setLineDash(back ? [2, 4] : [6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (!ruler) return;
  const { a, b, text } = ruler;
  const color = '#ffd077';
  if (b) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0b141c';
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  for (const [p, label] of [[a, 'A'], [b, 'B']]) {
    if (!p) continue;
    point(p, 7, '#0b141c');
    point(p, 4.5, color);
    ctx.font = '600 12px system-ui';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0b141c';
    ctx.strokeText(label, p[0] + 8, p[1] - 7);
    ctx.fillStyle = color;
    ctx.fillText(label, p[0] + 8, p[1] - 7);
  }
  if (!b) return;
  const x = (a[0] + b[0]) / 2;
  const y = (a[1] + b[1]) / 2 - 18;
  ctx.font = '600 13px system-ui';
  const width = ctx.measureText(text).width + 18;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 13, width, 24, 6);
  ctx.fillStyle = '#0b141c';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x - (width - 18) / 2, y + 3);
}
