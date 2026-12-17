// ─────────────────────────────────────────────────────────────────────────────
// GMC Overview · tilt-shift lens: a sharp horizontal band, the top and bottom of the frame soft
// (the miniature look of the USA road-trip reference). Two separable blur passes from three's own
// tilt-shift shaders; setStrength(0) turns it off (dives and the cloud fly-in stay crisp).
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { HorizontalTiltShiftShader } from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/addons/shaders/VerticalTiltShiftShader.js';

/**
 * @param renderer THREE.WebGLRenderer (alpha canvas)
 * @param scene    THREE.Scene
 * @param camera   THREE.Camera
 * @param opts     { focus: 0..1 from the bottom of the frame, maxPx: blur at full strength }
 * @returns {{ render(): void, setStrength(s: number): void, resize(): void }}
 */
export function createTiltShift(renderer, scene, camera, { focus = 0.42, maxPx = 3.2, grade = false, bloom = false } = {}) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  const rp = new RenderPass(scene, camera); rp.clearAlpha = 0;
  const h = new ShaderPass(HorizontalTiltShiftShader), v = new ShaderPass(VerticalTiltShiftShader);
  composer.addPass(rp);
  if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), .22, .6, .88));   // a soft glow off the brightest light only: the lens of a photo
  composer.addPass(h); composer.addPass(v); composer.addPass(new OutputPass());
  if (grade) composer.addPass(new ShaderPass(GRADE));
  let strength = 1;
  const apply = () => {
    const s = renderer.getSize(new THREE.Vector2());
    h.uniforms.h.value = maxPx * strength / s.x; v.uniforms.v.value = maxPx * strength / s.y;
    h.uniforms.r.value = v.uniforms.r.value = focus;
    h.enabled = v.enabled = strength > .01;
  };
  apply();
  return {
    render() { composer.render(); },
    setStrength(s) { s = Math.max(0, Math.min(1, s)); if (Math.abs(s - strength) > 1e-3) { strength = s; apply(); } },
    resize() { const s = renderer.getSize(new THREE.Vector2()); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(s.x, s.y); apply(); },
  };
}

/** experiment_1: a photographic grade in display space: a gentle S-curve, warm light and cool-green shade, richer greens, a soft vignette */
const GRADE = { uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() { vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb; float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(c, c * c * (3. - 2. * c), .2);                                                     // contrast: deeper shade, brighter light
      vec3 shade = vec3(.93, 1.0, 1.02), light = vec3(1.05, 1.0, .9);                              // split tone
      c *= mix(shade, light, smoothstep(.15, .75, l));
      float g = clamp((c.g - max(c.r, c.b)) * 4., 0., 1.); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1. + .18 * g + .06);   // greens a little richer
      vec2 q = vUv - .5; c *= 1. - .16 * smoothstep(.25, .85, dot(q, q) * 2.2);                     // vignette
      gl_FragColor = vec4(clamp(c * 1.05, 0., 1.), t.a); }` };
