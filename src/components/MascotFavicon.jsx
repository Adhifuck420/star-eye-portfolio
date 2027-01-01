import { useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Renders /models/lime_mascot_loop.glb on a tiny 64x64 offscreen WebGLRenderer
 * and updates the browser tab/URL bar <link rel="icon"> so the 3D mascot animates in the tab icon.
 */
export default function MascotFavicon() {
  useEffect(() => {
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/png';

    const size = 64;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(size, size);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
    camera.position.set(0, 0.15, 3.1);

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 4, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc8ff00, 1.5);
    rim.position.set(-3, -2, 2);
    scene.add(rim);

    let disposed = false;
    let mixer = null;
    let mascot = null;
    let timerId = null;
    const clock = new THREE.Clock();

    const loader = new GLTFLoader();
    loader.load('/models/lime_mascot_loop.glb', (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const bSize = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(bSize.x, bSize.y, bSize.z, 0.001);
      const s = 1.85 / maxDim;
      model.scale.setScalar(s);
      model.position.set(-center.x * s, -center.y * s, -center.z * s);
      scene.add(model);
      mascot = model;

      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        mixer.clipAction(gltf.animations[0]).play();
      }

      const tick = () => {
        if (disposed) return;
        if (!document.hidden) {
          const dt = clock.getDelta();
          if (mixer) mixer.update(dt);
          if (mascot) mascot.rotation.y += dt * 1.4;
          renderer.render(scene, camera);
          try {
            link.href = renderer.domElement.toDataURL('image/png');
          } catch {
            // ignore if canvas read blocked
          }
        }
        timerId = window.setTimeout(tick, 400);
      };
      tick();
    });

    return () => {
      disposed = true;
      if (timerId) clearTimeout(timerId);
      renderer.dispose();
    };
  }, []);

  return null;
}
