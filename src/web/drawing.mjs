// The orthographic viewer fits against its shorter edge. Use the same
// centered frame for ink, so resizing or opening Compare keeps it aligned.
export function drawingPoint([x, y], width, height) {
  const scale = Math.min(width, height);
  return [(x - .5) * width / scale, (y - .5) * height / scale]
    .map(value => Math.max(-32, Math.min(32, value)));
}

export function sameDrawingView(a, b) {
  if (!a || !b || a.projection !== b.projection) return false;
  const close = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x), Math.abs(y));
  // OrbitControls converts between Cartesian and spherical coordinates. Near
  // the poles its round-trip error scales with the orbit radius.
  const radius = Math.hypot(...b.position.map((number, index) => number - b.center[index]));
  const epsilon = 1e-8 * radius;
  if (!close(a.frame, b.frame) || !close(a.zoom, b.zoom)
    || !a.position.every((number, index) => Math.abs(number - b.position[index]) <= epsilon)
    || !a.center.every((number, index) => close(number, b.center[index]))
    || a.hidden.length !== b.hidden.length
    || a.section?.axis !== b.section?.axis || a.section?.flip !== b.section?.flip || a.section?.offset !== b.section?.offset) return false;
  const hidden = new Set(b.hidden);
  return a.hidden.every(id => hidden.has(id));
}

export function drawStrokes(ctx, strokes, width, height) {
  const scale = Math.min(width, height);
  const pixel = ([x, y]) => [width / 2 + x * scale, height / 2 + y * scale];
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const { kind, points, endOn } of strokes) {
    const start = pixel(points[0]);
    ctx.beginPath();
    ctx.moveTo(...start);
    for (const point of points.slice(1)) ctx.lineTo(...pixel(point));
    if (endOn) {
      const [x,y] = pixel(points[1]);
      ctx.beginPath();
      ctx.arc(x,y,8,0,Math.PI*2);
      if (endOn === 'toward') { ctx.moveTo(x+1,y); ctx.arc(x,y,1,0,Math.PI*2); }
      else {
        ctx.moveTo(x-4,y-4); ctx.lineTo(x+4,y+4);
        ctx.moveTo(x-4,y+4); ctx.lineTo(x+4,y-4);
      }
    } else if (kind === 'arrow' && points.length === 2) {
      const [x, y] = pixel(points[1]);
      const angle = Math.atan2(y - start[1], x - start[0]);
      const size = Math.min(17, Math.hypot(x - start[0], y - start[1]) * .48);
      for (const wing of [angle - .52, angle + .52]) {
        ctx.moveTo(x - Math.cos(wing) * size, y - Math.sin(wing) * size);
        ctx.lineTo(x, y);
      }
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#16101d';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fffef4';
    ctx.stroke();
  }
  ctx.restore();
}
