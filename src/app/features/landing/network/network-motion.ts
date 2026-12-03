interface NetworkPose {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly tilt: number;
  readonly opacity: number;
  readonly glowX: number;
}

export const networkScenes = [
  { anchor: null, pose: { x: 12, y: -5, scale: 1.16, tilt: -7, opacity: .86, glowX: 76 } },
  { anchor: 'platform', pose: { x: -10, y: 3, scale: 1.05, tilt: 4, opacity: .65, glowX: 24 } },
  { anchor: 'features', pose: { x: 1, y: -6, scale: 1.12, tilt: -4, opacity: .79, glowX: 54 } },
  { anchor: 'solutions', pose: { x: 8, y: 6, scale: 1.12, tilt: -7, opacity: .78, glowX: 67 } },
  { anchor: 'team', pose: { x: -13, y: -4, scale: 1.22, tilt: 5, opacity: .82, glowX: 22 } },
  { anchor: 'analytics', pose: { x: 11, y: 0, scale: 1.15, tilt: -5, opacity: .84, glowX: 78 } },
  { anchor: 'workflow', pose: { x: -6, y: 4, scale: 1.03, tilt: 5, opacity: .76, glowX: 38 } },
  { anchor: 'faq', pose: { x: 3, y: 5, scale: .96, tilt: 0, opacity: .31, glowX: 58 } },
  { anchor: 'access', pose: { x: 0, y: 9, scale: .92, tilt: 0, opacity: .42, glowX: 57 } }
] as const;

export interface NetworkStop {
  readonly at: number;
  readonly pose: NetworkPose;
}

export function networkPose(position: number, stops: readonly NetworkStop[]): NetworkPose {
  const first = stops[0];
  if (!first || !Number.isFinite(position)) {
    return first?.pose ?? networkScenes[0].pose;
  }
  const right = stops.findIndex(stop => stop.at >= position);
  if (right === 0) {
    return first.pose;
  }
  if (right === -1) {
    return stops[stops.length - 1].pose;
  }
  const from = stops[right - 1];
  const to = stops[right];
  const ratio = (position - from.at) / (to.at - from.at);
  const blend = ratio * ratio * (3 - 2 * ratio);
  const between = (a: number, b: number) => a + (b - a) * blend;
  return {
    x: between(from.pose.x, to.pose.x), y: between(from.pose.y, to.pose.y),
    scale: between(from.pose.scale, to.pose.scale), tilt: between(from.pose.tilt, to.pose.tilt),
    opacity: between(from.pose.opacity, to.pose.opacity), glowX: between(from.pose.glowX, to.pose.glowX)
  };
}
