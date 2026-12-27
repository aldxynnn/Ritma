import { CatmullRomCurve3, PerspectiveCamera, Vector3, MathUtils } from 'three';
import { gsap } from 'gsap';

// The parent Flutter controller owns time, momentum and reduced motion.
// A paused timeline makes every pose reversible, including mid-doorway.
export function makeDolly() {
  const camera = new PerspectiveCamera(64, 1, 0.042, 65);
  const pose = { rail: 0, entry: 0, studio: 0, turn: 0, exposure: 1.1, arrival: 1, landing: 0, desk: 0 };
  const track = gsap.timeline({ paused: true });
  track
    .to(pose, { rail: 1, duration: 2, ease: 'none' }, 0)
    .to(pose, { entry: 1.34, duration: 0.26, ease: 'power2.inOut' }, 0.132)
    .to(pose, { arrival: 0, duration: 0.41, ease: 'sine.inOut' }, 0)
    .to(pose, { exposure: 1.02, duration: 0.32, ease: 'sine.inOut' }, 0.275)
    .to(pose, { desk: 1, duration: 0.21, ease: 'sine.inOut' }, 0.285)
    .to(pose, { desk: 0, duration: 0.205, ease: 'sine.inOut' }, 0.495)
    .to(pose, { turn: 1, duration: 0.36, ease: 'sine.inOut' }, 0.64)
    .to(pose, { turn: 0, duration: 0.405, ease: 'sine.inOut' }, 1.02)
    .to(pose, { studio: 1.34, duration: 0.295, ease: 'power2.inOut' }, 1.257)
    .to(pose, { exposure: 1.085, duration: 0.32, ease: 'sine.inOut' }, 1.5)
    .to(pose, { landing: 1, duration: 0.395, ease: 'sine.inOut' }, 1.605);
  const route = new CatmullRomCurve3(
    [
      [0, 1.57, -5.94],
      [0, 1.55, -3.62],
      [0, 1.54, 0.4],
      [0.14, 1.56, 3.7],
      [-0.24, 1.52, 7.05],
      [0.065, 1.53, 10.66],
      [0.12, 1.58, 14.48],
      [0, 1.54, 17.7],
      [0.02, 1.34, 21.1],
    ].map((v) => new Vector3(...v)),
    false,
    'catmullrom',
    0.45,
  );
  const point = new Vector3();
  function seek(p, aspect) {
    track.time(p, true);
    route.getPoint(pose.rail, point);
    const tall = 1 - MathUtils.smoothstep(aspect, 0.5, 1.18);
    const { arrival, landing, desk, turn } = pose;
    const phase = point.z * 4.08;
    const walking = (1 - arrival) * (1 - landing);
    // Step right in the studio to reveal the front carriage without
    // placing the wall sign under the desktop headline.
    // The split in the campaign and the joint between the glass panels
    // share a vanishing point until the camera crosses the threshold.
    const x = point.x + 0.52 * (1 - tall) * landing + 0.014 * walking * Math.sin(phase);
    const y = point.y + 0.009 * walking * Math.sin(phase * 2);
    const yaw =
      -0.43 * desk +
      (0.573 + 0.12 * tall) * turn +
      (-0.139 + 0.706 * tall) * landing;
    const pitch =
      0.068 * arrival -
      0.087 * desk -
      (0.115 + 0.22 * tall) * turn -
      (0.153 + 0.304 * tall) * landing;
    camera.position.set(x, y, -point.z);
    camera.rotation.set(pitch, -yaw, 0, 'YXZ');
    camera.aspect = aspect;
    const lens =
      MathUtils.clamp(1.08 * aspect + 0.26, 1.06, 1.65) * (1 + 0.047 * turn);
    camera.fov = MathUtils.radToDeg(2 * Math.atan(1 / lens));
    camera.updateProjectionMatrix();
  }
  return { camera, pose, seek, dispose: () => track.kill() };
}
