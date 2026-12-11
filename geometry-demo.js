/* Illustrative WebGL demo; independent of the CrowPSX Unity package. */
(() => {
  "use strict";
  const c = document.getElementById("psx-geometry-canvas");
  const status = document.getElementById("psx-geometry-status");
  if (!c || !status) return;
  const yaw = document.getElementById("psx-geometry-yaw");
  const snap = document.getElementById("psx-geometry-snap");
  const affine = document.getElementById("psx-geometry-affine");
  const yval = document.getElementById("psx-geometry-yaw-value");
  const sval = document.getElementById("psx-geometry-snap-value");
  const gl = c.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) { status.textContent = "WebGL isn't available on this device. The explanation below still applies."; return; }
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  try {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, `
      precision mediump float;
      attribute vec2 aPosition;
      attribute vec2 aUV;
      uniform float uYaw;
      uniform float uSnap;
      uniform vec2 uAspect;
      varying vec2 vUV;
      varying vec2 vAffineUV;
      varying float vW;
      void main() {
        float x = aPosition.x * cos(uYaw);
        float z = 3.0 + aPosition.x * sin(uYaw);
        vec2 projected = vec2(x * uAspect.x, aPosition.y * uAspect.y) / z;
        if (uSnap > 0.0) {
          vec2 grid = vec2(uSnap, uSnap * (uAspect.x / uAspect.y));
          projected = floor(projected * grid + 0.5) / grid;
        }
        gl_Position = vec4(projected * z, 0.0, z);
        vUV = aUV;
        vAffineUV = aUV * z;
        vW = z;
      }`));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 vUV;
      varying vec2 vAffineUV;
      varying float vW;
      uniform float uAffine;
      void main() {
        vec2 uv = mix(vUV, vAffineUV / vW, uAffine);
        vec2 tile = vec2(uv.x * 8.0 + mod(floor(uv.y * 6.0), 2.0) * 0.5, uv.y * 6.0);
        vec2 f = fract(tile);
        float mortar = min(step(0.08, f.x), step(0.07, f.y));
        float tone = mod(floor(tile.x) + floor(tile.y), 3.0) / 3.0;
        vec3 brick = mix(vec3(0.49,0.24,0.17), vec3(0.76,0.47,0.30), tone);
        vec3 col = mix(vec3(0.13,0.12,0.13), brick, mortar);
        gl_FragColor = vec4(col, 1.0);
      }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    // Two triangles share a diagonal: affine UV interpolation is visibly different on each.
    const vertices = new Float32Array([
      -1.35,-1.0,0,0, 1.35,-1.0,1,0, 1.35,1.0,1,1,
      -1.35,-1.0,0,0, 1.35,1.0,1,1, -1.35,1.0,0,1
    ]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    for (const [name, offset] of [["aPosition", 0], ["aUV", 8]]) {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 16, offset);
    }
    const u = {};
    for (const name of ["uYaw","uSnap","uAspect","uAffine"]) u[name] = gl.getUniformLocation(program,name);
    function draw() {
      yval.textContent = yaw.value + "°";
      sval.textContent = snap.value === "0" ? "Off" : snap.value + " steps";
      gl.viewport(0, 0, c.width, c.height);
      gl.clearColor(.043,.052,.07,1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.uYaw, Number(yaw.value)*Math.PI/180);
      gl.uniform1f(u.uSnap, Number(snap.value));
      gl.uniform2f(u.uAspect, 1.65*c.height/c.width, 1.65);
      gl.uniform1f(u.uAffine, affine.checked ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      status.textContent = affine.checked ? "Affine UV interpolation" : "Perspective-correct UV interpolation";
    }
    for (const input of [yaw,snap,affine]) input.addEventListener("input", draw);
    draw();
  } catch (err) {
    console.warn("Geometry demonstration unavailable", err);
    status.textContent = "The interactive demonstration couldn't initialize. The guide remains available below.";
  }
})();
