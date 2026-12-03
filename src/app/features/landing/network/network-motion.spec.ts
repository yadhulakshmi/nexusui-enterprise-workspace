import { networkPose, networkScenes, NetworkStop } from './network-motion';

describe('Connected Enterprise Network scroll state', () => {
  const stops: readonly NetworkStop[] = [
    { at: 100, pose: networkScenes[0].pose },
    { at: 500, pose: networkScenes[1].pose },
    { at: 900, pose: networkScenes[2].pose }
  ];

  it('interpolates between section anchors and returns the same pose when scrolling back', () => {
    const outward = networkPose(300, stops);
    expect(outward.x).toBeCloseTo(1);
    expect(outward.glowX).toBeCloseTo(50);
    expect(outward.scale).toBeCloseTo(1.105);
    expect(networkPose(500, stops)).toEqual(stops[1].pose);
    expect(networkPose(300, stops)).toEqual(outward);
  });

  it('clamps outside the page and falls back to the initial scene without measurements', () => {
    expect(networkPose(0, stops)).toEqual(stops[0].pose);
    expect(networkPose(1000, stops)).toEqual(stops[2].pose);
    expect(networkPose(NaN, stops)).toEqual(stops[0].pose);
    expect(networkPose(100, [])).toEqual(networkScenes[0].pose);
  });
});
