// 3D-viewer: masker (massief) of de draak als lijnen (dun of dik). Sleep om te draaien.
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { STLLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/STLLoader.js';
import { OrbitControls } from 'https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const container = document.getElementById('viewer');
if (container) {
  const width = () => container.clientWidth;
  const height = () => container.clientHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);

  const camera = new THREE.PerspectiveCamera(35, width() / height(), 0.1, 10000);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width(), height());
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(1, 2, 3);
  scene.add(sun);

  const material = new THREE.MeshStandardMaterial({
    color: 0x111111, roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide,
  });

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.5;

  const loader = new STLLoader();
  let current = null;

  // Laad een model en zet het in het midden, met de camera op de juiste afstand
  function showModel(file) {
    loader.load(file, (geometry) => {
      if (current) {
        scene.remove(current);
        current.geometry.dispose();
      }
      geometry.center();
      geometry.computeBoundingSphere();
      const r = geometry.boundingSphere.radius;

      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2; // STL is Z-omhoog; hier Y-omhoog
      scene.add(mesh);
      current = mesh;

      camera.near = r / 100;
      camera.far = r * 100;
      camera.position.set(0, 0, r * 2.8);
      camera.updateProjectionMatrix();
      controls.target.set(0, 0, 0);
      controls.update();
    });
  }

  // Keuzeknoppen onder de viewer
  document.querySelectorAll('[data-model]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-model]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      showModel(btn.dataset.model);
    });
  });

  showModel('models/mask.stl');

  function animate() {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = width() / height();
    camera.updateProjectionMatrix();
    renderer.setSize(width(), height());
  });
}
