export type Position3D = [number, number, number];

type Hit = { type: string; transform: { position: number[] } };
type Camera = { position: number[]; forward: number[] };

// Du plus fiable au moins fiable. Un plan « infini » peut passer derrière l'objet : on l'ignore.
const PREFERRED = ['DepthPoint', 'ExistingPlaneUsingExtent', 'FeaturePoint'];
const DEFAULT_DISTANCE = 0.6; // mètres
const MIN_DISTANCE = 0.15;
const MAX_DISTANCE = 4;

const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Point réel visé au centre de l'écran. Sans surface reconnue, le repère se pose à 60 cm devant.
export function choosePosition(hits: Hit[], camera: Camera): Position3D {
  for (const type of PREFERRED) {
    const best = hits
      .filter((hit) => hit.type === type)
      .map((hit) => ({ position: hit.transform.position, away: distance(hit.transform.position, camera.position) }))
      .filter(({ away }) => away >= MIN_DISTANCE && away <= MAX_DISTANCE)
      .sort((a, b) => a.away - b.away)[0];
    if (best) return [best.position[0], best.position[1], best.position[2]];
  }
  const [x, y, z] = camera.position;
  const [dx, dy, dz] = camera.forward;
  return [x + dx * DEFAULT_DISTANCE, y + dy * DEFAULT_DISTANCE, z + dz * DEFAULT_DISTANCE];
}
