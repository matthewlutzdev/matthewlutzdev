// A brain made of particles. Positions are worked out once; all movement happens on the graphics chip.
(() => {
  const c = document.getElementById("brain"), gl = c && c.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: c.dataset.record === "1" });
  if (!gl) { document.documentElement.classList.add("no-gl"); return; }
  let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const N = 30000, data = new Float32Array(N * 9);
  const col = [[.42, .68, 1], [1, .77, .2], [.24, .86, .66], [.96, .36, .56], [.66, .56, 1]];
  const fold = (x, y, z) => Math.sin(x * 9 + 2.6 * Math.sin(z * 3.2 + y * 4.5) + 1.7 * Math.sin(y * 7 - x * 3));
  for (let i = 0; i < N; i++) {
    let x, y, z, k, a = 1, s = .6 + R() * R() * 2.2, kind = 0;
    const part = i / N;
    if (part < .7) {                                     // the two halves
      let f; do {
        const u = R() * 2 - 1, t = R() * 6.2832, r = Math.sqrt(1 - u * u);
        x = r * Math.cos(t); y = u; z = r * Math.sin(t); f = fold(x, y, z);
      } while (R() > .07 + Math.pow(1 - Math.abs(f), 2.2));
      k = x < -.42 ? 0 : x < .3 ? (y > .12 ? 1 : 2) : x < .62 ? (y > .1 ? 4 : 2) : 3;
      const d = 1 + .05 * (1 - Math.abs(f)), gap = .1 * Math.exp(-z * z * 60) * (y > -.2 ? 1 : 0);
      const flat = y < -.35 ? -.35 + (y + .35) * .45 : y;
      x *= 1.22 * d; z = z * .92 * d + Math.sign(z) * .035; y = (flat * .86 - gap) * d + .2 + .06 * Math.cos(x * 1.6);
      if (x < -.7) y -= .08 * (-x - .7);
      if (R() < .1) { const q = .3 + .65 * R(); x *= q; y = .2 + (y - .2) * q; z *= q; a = .7; }
    } else if (part < .76) {                              // the small one underneath
      const u = R() * 2 - 1, t = R() * 6.2832, r = Math.sqrt(1 - u * u);
      x = .74 + .36 * r * Math.cos(t); y = -.42 + .25 * (Math.round(u * 9) / 9 * .7 + u * .3); z = .5 * r * Math.sin(t); k = 4;
    } else if (part < .97) {                              // the sea
      x = (R() * 2 - 1) * 3.4; z = (R() * 2 - 1) * 1.7; y = -.98; kind = 1; const j = x + R() + R() - 1; k = j < -1 ? 0 : j < 0 ? 4 : j < 1 ? 3 : 2; s = 1.1 + R() * 1.6;
    } else { x = (R() * 2 - 1) * 3; y = R() * 2.4 - .9; z = (R() * 2 - 1) * 1.5; k = i % 5; a = .35; s *= .7; kind = 2; }
    const w = R() < .13 ? .6 : 0, p = col[k];
    data.set([x, y, z, p[0] + (1 - p[0]) * w, p[1] + (1 - p[1]) * w, p[2] + (1 - p[2]) * w, s * a, R(), kind], i * 9);
  }
  const vs = `attribute vec3 p;attribute vec3 c;attribute vec3 m;uniform float t,asp,px;uniform vec3 mouse;uniform vec2 tilt;varying vec3 v;varying float al;
  void main(){float L=t*.7853982;vec3 q=p;float yaw=.55*sin(L)+tilt.x,pit=.12+tilt.y;
  if(m.z<.5){float b=1.+.012*sin(L*2.);q=vec3(q.x*b,(q.y-.1)*b+.1,q.z*b);q+=.014*vec3(sin(L*2.+m.y*40.),cos(L*2.+m.y*63.),sin(L*3.+m.y*29.));}
  else if(m.z<1.5){q.y+=.15*sin(q.x*2.1+L*2.)+.07*cos(q.z*3.+q.x+L);yaw*=.12;pit=.2;}
  else{q+=.08*vec3(sin(L+m.y*50.),cos(L+m.y*70.),0.);yaw*=.3;}
  float s=sin(yaw),o=cos(yaw);q.xz=mat2(o,s,-s,o)*q.xz;s=sin(pit);o=cos(pit);q.yz=mat2(o,s,-s,o)*q.yz;
  float d=3.6-q.z;vec2 g=q.xy*2.35/d;g.x/=asp;g.y+=.02;
  vec2 e=g-mouse.xy;e.x*=asp;float n=length(e);g+=mouse.z*normalize(e+1e-4)*vec2(1./asp,1.)*.2*exp(-n*n*22.);
  float wave=pow(.5+.5*sin(p.x*2.6+p.y*1.4-L*4.),18.);if(m.z>.5)wave*=.3;
  gl_Position=vec4(g,0.,1.);gl_PointSize=px*(m.x*2.1+wave*2.2+.9)*3.1/d*(m.z<.5&&m.y>.985?1.9:1.);
  al=(m.z<.5?clamp(1.3-(d-2.5)*.62,.07,1.):m.z<1.5?clamp(1.5-(d-1.6)*.3,.25,1.):.5)*(.62+.38*sin(L*3.+m.y*90.))*(1.+wave*.9);v=mix(c,vec3(1.),wave*.3);}`;
  const fs = `precision mediump float;varying vec3 v;varying float al;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(v*(a*a*1.5+a*.12)*al,1.);}`;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  ["p", "c", "m"].forEach((n, i) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 36, i * 12); });
  const U = n => gl.getUniformLocation(pr, n), u = { t: U("t"), asp: U("asp"), px: U("px"), mouse: U("mouse"), tilt: U("tilt") };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(.022, .024, .043, 1);
  const size = () => { const r = Math.min(devicePixelRatio || 1, 2); c.width = c.clientWidth * r; c.height = c.clientHeight * r; };
  const m = { x: 0, y: 0, on: 0, to: 0, tx: 0, ty: 0 };
  const draw = t => {
    gl.viewport(0, 0, c.width, c.height); gl.clear(gl.COLOR_BUFFER_BIT);
    m.on += (m.to - m.on) * .1; m.tx += ((m.to ? m.x * .5 : 0) - m.tx) * .06; m.ty += ((m.to ? -m.y * .25 : 0) - m.ty) * .06;
    gl.uniform1f(u.t, t); gl.uniform1f(u.asp, c.width / c.height); gl.uniform1f(u.px, c.height / 520); gl.uniform3f(u.mouse, m.x, m.y, m.on); gl.uniform2f(u.tilt, m.tx, m.ty);
    gl.drawArrays(gl.POINTS, 0, N);
  };
  size(); window.drawBrain = draw; if (c.dataset.record === "1") return;
  c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); m.x = (e.clientX - r.left) / r.width * 2 - 1; m.y = 1 - (e.clientY - r.top) / r.height * 2; m.to = 1; });
  c.addEventListener("pointerleave", () => { m.to = 0; });
  const b = document.getElementById("pause"); let seen = false, go = !matchMedia("(prefers-reduced-motion:reduce)").matches, id = 0, t = 1, last = 0;
  const step = n => { t += Math.min(.05, (n - last) / 1000); last = n; draw(t); id = requestAnimationFrame(step); };
  const sync = () => { cancelAnimationFrame(id); b.textContent = go ? "Pause" : "Play"; if (go && seen) { last = performance.now(); id = requestAnimationFrame(step); } else draw(t); };
  b.hidden = false; b.onclick = () => { go = !go; sync(); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; sync(); }).observe(c);
  addEventListener("resize", () => { size(); draw(t); });
})();
