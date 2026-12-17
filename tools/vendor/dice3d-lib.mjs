// Entrée du paquet js/vendor/dice3d-lib.js : les morceaux de three.js et de cannon-es dont js/ui/dice3d.js se sert.
// Construire (three 0.187.0, cannon-es 0.20.0, esbuild) depuis un dossier où ils sont installés :
//   npx esbuild tools/vendor/dice3d-lib.mjs --bundle --format=esm --minify --legal-comments=eof --outfile=js/vendor/dice3d-lib.js
export {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, Group, PlaneGeometry, CanvasTexture, Color, Vector2, Vector3, Quaternion, Plane, Raycaster,
  MeshToonMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, AmbientLight, DataTexture, RedFormat, NearestFilter,
  LinearMipmapLinearFilter, LinearFilter, SRGBColorSpace, BackSide, NoToneMapping,
} from 'three';
export { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export { World, Body, Box, Plane as CPlane, Vec3, Material as CMaterial, ContactMaterial, Quaternion as CQuat, NaiveBroadphase, SAPBroadphase } from 'cannon-es';
