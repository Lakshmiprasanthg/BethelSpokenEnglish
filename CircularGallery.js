import {
  Camera, Mesh, Plane, Program, Renderer, Texture, Transform
} from 'https://cdn.jsdelivr.net/npm/ogl@1.0.11/src/index.js';

function debounce(fn, wait) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}
function lerp(a, b, t) { return a + (b - a) * t; }
function autoBind(inst) {
  const proto = Object.getPrototypeOf(inst);
  Object.getOwnPropertyNames(proto).forEach(k => {
    if (k !== 'constructor' && typeof inst[k] === 'function') inst[k] = inst[k].bind(inst);
  });
}

function createTextTexture(gl, text, font = 'bold 30px monospace', color = '#f2ece2', maxWidth = 900) {
  const cvs = document.createElement('canvas');
  const ctx = cvs.getContext('2d');
  const fontPx = parseInt(font, 10) || 30;
  const lineHeight = Math.ceil(fontPx * 1.2);
  ctx.font = font;

  const words = String(text || '').split(' ');
  const lines = [];
  let current = '';
  words.forEach(word => {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  if (!lines.length) lines.push('');

  const tw = Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width)));
  const th = lineHeight * lines.length;
  cvs.width  = tw + 40;
  cvs.height = th + 24;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  lines.forEach((line, index) => {
    ctx.fillText(line, cvs.width / 2, 12 + index * lineHeight);
  });
  const tex = new Texture(gl, { generateMipmaps: false });
  tex.image = cvs;
  return { texture: tex, width: cvs.width, height: cvs.height };
}

/* ─── Title ────────────────────────────────────────────────── */
class Title {
  constructor({ gl, plane, renderer, name, description, textColor = '#f2ece2', font = '30px sans-serif' }) {
    autoBind(this);
    this.gl = gl; this.plane = plane; this.renderer = renderer;
    this.name = name || '';
    this.description = description || this.name;
    this.textColor = textColor;
    this.font = font;
    this.currentMode = 'name';
    this.createMesh();
  }
  createMesh() {
    this.nameData = createTextTexture(this.gl, this.name, this.font, this.textColor, 760);
    this.descriptionData = createTextTexture(this.gl, this.description, '600 22px Inter, sans-serif', this.textColor, 840);
    const { texture, width, height } = this.nameData;
    const geo = new Plane(this.gl);
    const prog = new Program(this.gl, {
      vertex: `
        attribute vec3 position; attribute vec2 uv;
        uniform mat4 modelViewMatrix, projectionMatrix;
        varying vec2 vUv;
        void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragment: `
        precision highp float;
        uniform sampler2D tMap;
        uniform float uAlpha;
        varying vec2 vUv;
        void main(){
          vec4 c=texture2D(tMap,vUv);
          if(c.a<0.1)discard;
          gl_FragColor=vec4(c.rgb, c.a * uAlpha);
        }`,
      uniforms: {
        tMap: { value: texture },
        uAlpha: { value: 0.0 }
      },
      transparent: true
    });
    this.mesh = new Mesh(this.gl, { geometry: geo, program: prog });
    const aspect = width / height;
    const th = this.plane.scale.y * 0.18;
    const tw = th * aspect;
    this.mesh.scale.set(tw, th, 1);
    // Default position: below image
    this.defaultY = -this.plane.scale.y * 0.5 - th * 0.5 - 0.05;
    // Hover position: centered on image
    this.hoverY = 0;
    this.mesh.position.y = this.defaultY;
    this.mesh.setParent(this.plane);
  }
  setMode(mode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    const data = mode === 'description' ? this.descriptionData : this.nameData;
    this.mesh.program.uniforms.tMap.value = data.texture;

    const aspect = data.width / data.height;
    const baseY = mode === 'description' ? this.plane.scale.y * 0.12 : this.plane.scale.y * 0.18;
    this.mesh.scale.set(baseY * aspect, baseY, 1);
  }
  update({ hover, selected }) {
    if (!this.mesh || !this.mesh.program) return;

    if (selected > 0.02) {
      this.setMode('description');
      this.mesh.position.y = 0;
      this.mesh.program.uniforms.uAlpha.value = selected;
      return;
    }

    this.setMode('name');
    this.mesh.position.y = lerp(this.defaultY, this.hoverY, hover);
    this.mesh.program.uniforms.uAlpha.value = hover;
    const baseScale = this.plane.scale.y * 0.18;
    const aspect = this.mesh.scale.x / this.mesh.scale.y;
    const s = baseScale * (1 + hover * 0.25);
    this.mesh.scale.set(s * aspect, s, 1);
  }
}

/* ─── Media ─────────────────────────────────────────────────── */
class Media {
  constructor({ geometry, gl, image, index, length, renderer, scene, screen, name, description, viewport, bend, textColor, borderRadius, font }) {
    this.extra = 0;
    this.hoverTarget  = 0;
    this.hoverCurrent = 0;
    this.selectedTarget = 0;
    this.selectedCurrent = 0;
    Object.assign(this, { geometry, gl, image, index, length, renderer, scene, screen, name, description, viewport, bend, textColor, borderRadius: borderRadius || 0, font });
    this.createShader();
    this.createMesh();
    this.createTitle();
    this.onResize();
  }
  createShader() {
    const texture = new Texture(this.gl, { generateMipmaps: true });
    this.program = new Program(this.gl, {
      depthTest: false, depthWrite: false,
      vertex: `
        precision highp float;
        attribute vec3 position; attribute vec2 uv;
        uniform mat4 modelViewMatrix, projectionMatrix;
        uniform float uTime, uSpeed;
        varying vec2 vUv;
        void main(){
          vUv=uv; vec3 p=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
        }`,
      fragment: `
        precision highp float;
        uniform vec2 uImageSizes, uPlaneSizes;
        uniform sampler2D tMap;
        uniform float uBorderRadius;
        varying vec2 vUv;

        float roundedBoxSDF(vec2 p, vec2 b, float r){
          vec2 d=abs(p)-b;
          return length(max(d,vec2(0.0)))+min(max(d.x,d.y),0.0)-r;
        }

        void main(){
          // Cover-fit ratio
          vec2 ratio=vec2(
            min((uPlaneSizes.x/uPlaneSizes.y)/(uImageSizes.x/uImageSizes.y),1.0),
            min((uPlaneSizes.y/uPlaneSizes.x)/(uImageSizes.y/uImageSizes.x),1.0)
          );
          vec2 uv=vec2(vUv.x*ratio.x+(1.0-ratio.x)*0.5, vUv.y*ratio.y+(1.0-ratio.y)*0.5);

          vec4 color = texture2D(tMap, uv);

          // Rounded corners
          float d = roundedBoxSDF(vUv-0.5, vec2(0.5-uBorderRadius), uBorderRadius);
          float alpha = 1.0 - smoothstep(-0.002, 0.002, d);

          gl_FragColor = vec4(color.rgb, alpha);
        }`,
      uniforms: {
        tMap:         { value: texture },
        uPlaneSizes:  { value: [0, 0] },
        uImageSizes:  { value: [0, 0] },
        uSpeed:       { value: 0 },
        uTime:        { value: 100 * Math.random() },
        uBorderRadius:{ value: this.borderRadius }
      },
      transparent: true
    });
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = this.image;
    img.onload = () => {
      texture.image = img;
      this.program.uniforms.uImageSizes.value = [img.naturalWidth, img.naturalHeight];
    };
  }
  createMesh() {
    this.plane = new Mesh(this.gl, { geometry: this.geometry, program: this.program });
    this.plane.setParent(this.scene);
  }
  createTitle() {
    this.title = null;
  }
  update(scroll, direction) {
    this.plane.position.x = this.x - scroll.current - this.extra;
    const x = this.plane.position.x;
    const H = this.viewport.width / 2;
    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const B = Math.abs(this.bend);
      const R = (H*H + B*B) / (2*B);
      const ex = Math.min(Math.abs(x), H);
      const arc = R - Math.sqrt(R*R - ex*ex);
      if (this.bend > 0) {
        this.plane.position.y = -arc;
        this.plane.rotation.z = -Math.sign(x) * Math.asin(ex / R);
      } else {
        this.plane.position.y = arc;
        this.plane.rotation.z = Math.sign(x) * Math.asin(ex / R);
      }
    }
    this.speed = scroll.current - scroll.last;
    this.program.uniforms.uTime.value  += 0.04;
    this.program.uniforms.uSpeed.value  = this.speed;

    // Smooth hover and selected transitions
    this.hoverCurrent = lerp(this.hoverCurrent, this.hoverTarget, 0.08);
    this.selectedCurrent = lerp(this.selectedCurrent, this.selectedTarget, 0.1);
    if (this.title) this.title.update({ hover: this.hoverCurrent, selected: this.selectedCurrent });

    const po = this.plane.scale.x / 2;
    const vo = this.viewport.width / 2;
    this.isBefore = this.plane.position.x + po < -vo;
    this.isAfter  = this.plane.position.x - po > vo;
    if (direction === 'right' && this.isBefore) { this.extra -= this.widthTotal; this.isBefore = this.isAfter = false; }
    if (direction === 'left'  && this.isAfter)  { this.extra += this.widthTotal; this.isBefore = this.isAfter = false; }
  }
  onResize({ screen, viewport } = {}) {
    if (screen)   this.screen   = screen;
    if (viewport) this.viewport = viewport;
    this.scale = this.screen.height / 1500;
    this.plane.scale.y = (this.viewport.height * (900 * this.scale)) / this.screen.height;
    this.plane.scale.x = (this.viewport.width  * (700 * this.scale)) / this.screen.width;
    this.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y];
    this.padding    = 2;
    this.width      = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x          = this.width * this.index;
  }
}

/* ─── App ───────────────────────────────────────────────────── */
class App {
  constructor(container, {
    items, bend = 3, textColor = '#f2ece2',
    borderRadius = 0.05, font = 'bold 30px Sora, sans-serif',
    scrollSpeed = 2, scrollEase = 0.05
  } = {}) {
    this.container   = container;
    this.scrollSpeed = scrollSpeed;
    this.scroll      = { ease: scrollEase, current: 0, target: 0, last: 0 };
    this.mouse       = { x: 0, y: 0 };
    this.selectedMedia = null;
    this.hoveredMedia = null;
    this.onCheckDebounce = debounce(this.onCheck.bind(this), 200);
    this.createRenderer();
    this.createCaption();
    this.createCamera();
    this.createScene();
    this.onResize();
    this.createGeometry();
    this.createMedias(items, bend, textColor, borderRadius, font);
    this.update();
    this.addEventListeners();
  }
  createRenderer() {
    this.renderer = new Renderer({ alpha: true, antialias: true, dpr: Math.min(window.devicePixelRatio || 1, 2) });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    this.container.appendChild(this.gl.canvas);
  }
  createCaption() {
    this.caption = document.createElement('div');
    this.caption.className = 'circular-gallery-caption';
    this.container.appendChild(this.caption);
  }
  createCamera() {
    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
  }
  createScene() { this.scene = new Transform(); }
  createGeometry() {
    this.planeGeometry = new Plane(this.gl, { heightSegments: 50, widthSegments: 100 });
  }
  createMedias(items, bend, textColor, borderRadius, font) {
    const galleryItems = (items && items.length) ? items : [];
    this.mediasImages = galleryItems.concat(galleryItems);
    this.medias = this.mediasImages.map((data, index) => new Media({
      geometry: this.planeGeometry, gl: this.gl, image: data.image, index,
      length: this.mediasImages.length, renderer: this.renderer,
      scene: this.scene, screen: this.screen,
      name: data.name || data.text || '',
      description: data.description || data.text || '',
      viewport: this.viewport, bend, textColor, borderRadius, font
    }));
  }

  getMediaFromPointer(screenX, screenY) {
    if (!this.medias || !this.medias.length) return null;
    const hw = this.viewport.width / 2;
    const hh = this.viewport.height / 2;
    const wx = ((screenX / this.screen.width) * 2 - 1) * hw;
    const wy = (1 - (screenY / this.screen.height) * 2) * hh;

    const hits = this.medias.filter(m => {
      const px = m.plane.position.x;
      const py = m.plane.position.y;
      const hw2 = m.plane.scale.x / 2;
      const hh2 = m.plane.scale.y / 2;
      return Math.abs(wx - px) < hw2 && Math.abs(wy - py) < hh2;
    });

    if (!hits.length) return null;
    hits.sort((a, b) => Math.abs(a.plane.position.x) - Math.abs(b.plane.position.x));
    return hits[0];
  }

  focusMedia(media) {
    if (!media) return;
    const baseTarget = media.x - media.extra;
    const cycle = media.widthTotal;
    const step = Math.round((this.scroll.current - baseTarget) / cycle);
    this.scroll.target = baseTarget + step * cycle;
  }

  setSelectedMedia(media) {
    this.selectedMedia = media || null;
    if (!this.medias) return;

    this.medias.forEach(m => {
      m.selectedTarget = media && m === media ? 1 : 0;
      if (media && m === media) m.hoverTarget = 0;
    });

    if (media) this.focusMedia(media);
    this.updateCaption();
  }

  updateCaption() {
    if (!this.caption) return;

    if (this.selectedMedia) {
      const text = (this.selectedMedia.description || this.selectedMedia.name || '').trim();
      this.caption.textContent = text;
      this.caption.classList.toggle('visible', text.length > 0);
      return;
    }

    if (this.hoveredMedia) {
      const text = (this.hoveredMedia.name || '').trim();
      this.caption.textContent = text;
      this.caption.classList.toggle('visible', text.length > 0);
      return;
    }

    this.caption.textContent = '';
    this.caption.classList.remove('visible');
  }

  /* ── hover hit-test: screen px → world coords ── */
  updateHover() {
    if (!this.medias) return;
    const hw = this.viewport.width  / 2;
    const hh = this.viewport.height / 2;
    // NDC → world (at z=0 plane)
    const wx = ((this.mouse.x / this.screen.width)  * 2 - 1) * hw;
    const wy = (1 - (this.mouse.y / this.screen.height) * 2) * hh;

    const hits = [];
    this.medias.forEach(m => {
      const px = m.plane.position.x;
      const py = m.plane.position.y;
      const hw2 = m.plane.scale.x / 2;
      const hh2 = m.plane.scale.y / 2;
      const hit = Math.abs(wx - px) < hw2 && Math.abs(wy - py) < hh2;
      m.hoverTarget = hit ? 1 : 0;
      if (hit) hits.push(m);
    });

    if (hits.length) {
      hits.sort((a, b) => Math.abs(a.plane.position.x) - Math.abs(b.plane.position.x));
      this.hoveredMedia = hits[0];
    } else {
      this.hoveredMedia = null;
    }

    this.updateCaption();
  }

  onMouseMove(e) {
    const rect = this.container.getBoundingClientRect();
    this.mouse.x = (e.clientX || (e.touches && e.touches[0].clientX) || 0) - rect.left;
    this.mouse.y = (e.clientY || (e.touches && e.touches[0].clientY) || 0) - rect.top;
  }
  onMouseLeave() {
    if (this.medias) this.medias.forEach(m => m.hoverTarget = 0);
    this.hoveredMedia = null;
    this.updateCaption();
  }

  onClick(e) {
    const rect = this.container.getBoundingClientRect();
    const x = (e.clientX || 0) - rect.left;
    const y = (e.clientY || 0) - rect.top;
    const media = this.getMediaFromPointer(x, y);

    if (!media) {
      this.setSelectedMedia(null);
      return;
    }

    this.setSelectedMedia(media);
  }

  onTouchDown(e) {
    this.isDown = true;
    this.scroll.position = this.scroll.current;
    this.start = e.touches ? e.touches[0].clientX : e.clientX;
  }
  onTouchMove(e) {
    if (!this.isDown) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    this.scroll.target = this.scroll.position + (this.start - x) * (this.scrollSpeed * 0.025);
  }
  onTouchUp() { this.isDown = false; this.onCheck(); }
  onWheel(e) {
    const delta = e.deltaY || e.wheelDelta || e.detail;
    this.scroll.target += (delta > 0 ? this.scrollSpeed : -this.scrollSpeed) * 0.2;
    this.onCheckDebounce();
  }
  onCheck() {
    if (!this.medias || !this.medias[0]) return;
    const w = this.medias[0].width;
    const idx = Math.round(Math.abs(this.scroll.target) / w);
    const item = w * idx;
    this.scroll.target = this.scroll.target < 0 ? -item : item;
  }
  onResize() {
    this.screen = { width: this.container.clientWidth, height: this.container.clientHeight };
    this.renderer.setSize(this.screen.width, this.screen.height);
    this.camera.perspective({ aspect: this.screen.width / this.screen.height });
    const fov    = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
    this.viewport = { width: height * this.camera.aspect, height };
    if (this.medias) this.medias.forEach(m => m.onResize({ screen: this.screen, viewport: this.viewport }));
  }
  update() {
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);
    const dir = this.scroll.current > this.scroll.last ? 'right' : 'left';
    this.updateHover();
    if (this.medias) this.medias.forEach(m => m.update(this.scroll, dir));
    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.scroll.last = this.scroll.current;
    this.raf = requestAnimationFrame(this.update.bind(this));
  }
  addEventListeners() {
    this._onResize     = this.onResize.bind(this);
    this._onWheel      = this.onWheel.bind(this);
    this._onTouchDown  = this.onTouchDown.bind(this);
    this._onTouchMove  = this.onTouchMove.bind(this);
    this._onTouchUp    = this.onTouchUp.bind(this);
    this._onMouseMove  = this.onMouseMove.bind(this);
    this._onMouseLeave = this.onMouseLeave.bind(this);
    this._onClick      = this.onClick.bind(this);

    window.addEventListener('resize',    this._onResize);
    window.addEventListener('wheel',     this._onWheel,     { passive: true });
    window.addEventListener('mousewheel',this._onWheel,     { passive: true });
    window.addEventListener('mousedown', this._onTouchDown);
    window.addEventListener('mousemove', this._onTouchMove);
    window.addEventListener('mouseup',   this._onTouchUp);
    window.addEventListener('touchstart',this._onTouchDown, { passive: true });
    window.addEventListener('touchmove', this._onTouchMove, { passive: true });
    window.addEventListener('touchend',  this._onTouchUp);

    // Hover tracking — scoped to container
    this.container.addEventListener('mousemove',  this._onMouseMove);
    this.container.addEventListener('mouseleave', this._onMouseLeave);
    this.container.addEventListener('click',      this._onClick);
    this.container.addEventListener('touchmove',  this._onMouseMove, { passive: true });
  }
  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize',     this._onResize);
    window.removeEventListener('wheel',      this._onWheel);
    window.removeEventListener('mousewheel', this._onWheel);
    window.removeEventListener('mousedown',  this._onTouchDown);
    window.removeEventListener('mousemove',  this._onTouchMove);
    window.removeEventListener('mouseup',    this._onTouchUp);
    window.removeEventListener('touchstart', this._onTouchDown);
    window.removeEventListener('touchmove',  this._onTouchMove);
    window.removeEventListener('touchend',   this._onTouchUp);
    this.container.removeEventListener('mousemove',  this._onMouseMove);
    this.container.removeEventListener('mouseleave', this._onMouseLeave);
    this.container.removeEventListener('click',      this._onClick);
    if (this.caption && this.caption.parentNode) this.caption.parentNode.removeChild(this.caption);
    if (this.gl.canvas.parentNode) this.gl.canvas.parentNode.removeChild(this.gl.canvas);
  }
}

export function mountCircularGallery(container, options = {}) {
  return new App(container, options);
}
