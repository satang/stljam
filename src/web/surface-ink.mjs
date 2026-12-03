import * as THREE from 'three';

// Each segment expands in screen space so ink stays legible at every zoom.
// The regular material supplies depth testing and the active section plane.
export function surfaceInk(stroke, parts) {
  const group = new THREE.Group();
  const byPart = new Map();
  for (let i = 1; i < stroke.surface.length; i++) {
    const a = stroke.surface[i - 1], b = stroke.surface[i];
    if (!a || !b || a.partId !== b.partId || !parts.has(a.partId)) continue;
    const segments = byPart.get(a.partId) ?? [];
    segments.push([a.point, b.point]);
    byPart.set(a.partId, segments);
  }
  for (const [partId, segments] of byPart) {
    const positions = [], others = [], offsets = [];
    function quad(a, b, wing) {
      for (const [end, side] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]]) {
        positions.push(...(end ? b : a));
        others.push(...(end ? a : b));
        offsets.push(end ? -side : side, wing && !end ? wing : 0, end ? 1 : 0);
      }
    }
    for (const [a,b] of segments) {
      quad(a,b,0);
      if (stroke.kind === 'arrow') { quad(a,b,-1); quad(a,b,1); }
    }
    for (const [color, thickness] of [[0x16101d, 5], [0xfffef4, 2.8]]) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('otherEnd', new THREE.Float32BufferAttribute(others, 3));
      geometry.setAttribute('inkOffset', new THREE.Float32BufferAttribute(offsets, 3));
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
      const size = { value: new THREE.Vector2(1,1) };
      material.onBeforeCompile = shader => {
        shader.uniforms.inkSize = size;
        shader.uniforms.inkWidth = { value: thickness };
        shader.vertexShader = 'attribute vec3 otherEnd, inkOffset; uniform vec2 inkSize; uniform float inkWidth;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', [
          '#include <project_vertex>',
          'vec4 other = projectionMatrix * modelViewMatrix * vec4(otherEnd, 1.);',
          'vec2 delta = (other.xy/other.w - gl_Position.xy/gl_Position.w) * inkSize * .5;',
          'vec2 dir = delta / max(length(delta), .001);',
          'vec2 normal = vec2(-dir.y, dir.x);',
          'if (inkOffset.y != 0.) {',
          '  float head = min(14., length(delta)*.45);',
          '  gl_Position = other;',
          '  gl_Position.xy += (-dir + normal*inkOffset.y*.55)*head*2./inkSize * other.w;',
          '}',
          'gl_Position.xy += normal * inkOffset.x * inkWidth / inkSize * gl_Position.w;',
          'gl_Position.z -= .000004 * gl_Position.w;'
        ].join('\n'));
      };
      const mesh = new THREE.Mesh(geometry, material);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(parts.get(partId).matrixWorld);
      mesh.userData = { partId, size };
      mesh.renderOrder = thickness === 5 ? 3 : 4;
      group.add(mesh);
    }
  }
  return group;
}
