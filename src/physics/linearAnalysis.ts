import GAME_CONFIG from '@/constants/gameConfig';
import { LaserConfig, LinearConfig, LinearSlopePointConfig, LinearSlopeInterceptConfig, LinearTwoPointsConfig } from '@/types/game';

const W = GAME_CONFIG.WORLD_W;
const H = GAME_CONFIG.WORLD_H;

type linesInput = (s1: number, i1: number, s2: number, i2: number) =>
                  null | { x: number, y: number };

export const getLineIntersect: linesInput = (s1, i1, s2, i2) => {
  const isFinite1 = Number.isFinite(s1);
  const isFinite2 = Number.isFinite(s2);

  if (!isFinite1 && !isFinite2) return null;

  if (!isFinite1) {
    return {x: i1, y: s2 * i1 + i2};
  }

  if (!isFinite2) {
    return {x: i2, y: s1 * i2 + i1};
  }

  if (s1 === s2) return null;
  
  const x = (i2 - i1) / (s1 - s2);
  const y = s1 * x + i1;
  return {x, y};
};

export function expectLineIntersect(s1: number, i1: number, s2: number, i2: number) {
  const result = getLineIntersect(s1, i1, s2, i2);
  if (!result) {
    throw new Error(`[linearAnalysis] Cannot calculate intersection of parallel lines. (s1: ${s1}, s2: ${s2})`);
  }
  return result;
}

type basicInput = { slope: number, intercept: number };
type pointsInput = { x1: number, y1: number, x2: number, y2: number };
type slopeInput = { slope: number, x1: number, y1: number };

export interface LineModel {
  slope: number;
  intercept: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function getLineProps(elements: basicInput | pointsInput | slopeInput): LineModel {
  const ret: LineModel = { slope: NaN, intercept: NaN, x1: NaN, y1: NaN, x2: NaN, y2: NaN };
  if ("intercept" in elements) {
    ret.slope = elements.slope;
    ret.intercept = elements.intercept;
  } else if ("x2" in elements) {
    if (elements.x1 === elements.x2) {
      ret.slope = Infinity;
      ret.intercept = elements.x1;
    } else {
      ret.slope = (elements.y1 - elements.y2) / (elements.x1 - elements.x2);
      ret.intercept = elements.y1 - ret.slope * elements.x1;
    }
  } else {
    ret.slope = elements.slope;
    ret.intercept = !isFinite(ret.slope) ? elements.x1 : elements.y1 - ret.slope * elements.x1;
  }

  const MIN_X = -GAME_CONFIG.WORLD_W;
  const MAX_X =  GAME_CONFIG.WORLD_W;
  const MIN_Y = -GAME_CONFIG.WORLD_H;
  const MAX_Y =  GAME_CONFIG.WORLD_H;

  if (!isFinite(ret.slope)) {
    ret.x1 = ret.intercept;
    ret.y1 = MIN_Y;
    ret.x2 = ret.intercept;
    ret.y2 = MAX_Y;
  } else if (ret.slope === 0) {
    ret.x1 = MIN_X;
    ret.y1 = ret.intercept;
    ret.x2 = MAX_X;
    ret.y2 = ret.intercept;
  } else {
    const l = expectLineIntersect(ret.slope, ret.intercept, Infinity, MIN_X);
    const r = expectLineIntersect(ret.slope, ret.intercept, Infinity, MAX_X);
    const d = expectLineIntersect(ret.slope, ret.intercept, 0, MIN_Y);
    const u = expectLineIntersect(ret.slope, ret.intercept, 0, MAX_Y);

    const candidates = [l, r, d, u];

    const EPS = 0.01;
    const inBoundsPoints = candidates.filter(p => 
      p.x >= MIN_X - EPS && p.x <= MAX_X + EPS &&
      p.y >= MIN_Y - EPS && p.y <= MAX_Y + EPS
    );

    const validPoints: typeof inBoundsPoints = [];
    for (const p of inBoundsPoints) {
      const isDuplicate = validPoints.some(saved => 
        Math.abs(saved.x - p.x) < EPS && Math.abs(saved.y - p.y) < EPS
      );
      if (!isDuplicate) validPoints.push(p);
    }

    if (validPoints.length >= 2) {
      ret.x1 = validPoints[0].x;
      ret.y1 = validPoints[0].y;
      ret.x2 = validPoints[1].x;
      ret.y2 = validPoints[1].y;
    } else {
      throw new Error(`[linearAnalysis] Failed to find 2 distinct boundary intersections for slope: ${ret.slope}`);
    }
  }
  return ret;
}

export function getLinePropsFromConfig(
  config: LinearConfig,
  customInputs: Record<string, string> = config.inputs ?? {}
  ): LineModel | null {
  try {
    const inputs = {
      ...config.inputs,
      ...customInputs,
    };

    switch (config.mode) {
      case 'slope-point': {
        const slope = Number(inputs.slope ?? config.slope);
        const x1 = Number(inputs.point_x ?? config.point.x);
        const y1 = Number(inputs.point_y ?? config.point.y);

        if (isNaN(slope) || isNaN(x1) || isNaN(y1)) return null;
        return getLineProps({ slope, x1, y1 });
      }

      case 'slope-intercept': {
        const slope = Number(inputs.slope ?? config.slope);
        const intercept = Number(inputs.intercept ?? config.intercept);

        if (isNaN(slope) || isNaN(intercept)) return null;
        return getLineProps({ slope, intercept });
      }

      case 'two-points': {
        const x1 = Number(inputs.p1_x ?? config.p1.x);
        const y1 = Number(inputs.p1_y ?? config.p1.y);
        const x2 = Number(inputs.p2_x ?? config.p2.x);
        const y2 = Number(inputs.p2_y ?? config.p2.y);

        if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) return null;
        return getLineProps({ x1, y1, x2, y2});
      }

      default:
        return null;
    }
  } catch (e) {
    return null;
  }
}

export interface AnchorPoint {
  x: number;
  y: number;
  color: number;
  label?: string;
}

export function getLaserAnchorPoints(
  config: LaserConfig,
  customInputs: Record<string, string> = config.inputs ?? {}
): AnchorPoint[] {
  const inputs = { ...config.inputs, ...customInputs };

  if (config.type === 'linear') {
    switch (config.mode) {
      case 'slope-intercept': {
        const b = Number(inputs.intercept ?? config.intercept);
        return Number.isFinite(b)
          ? [{ x: 0, y: b, color: GAME_CONFIG.ANCHOR_COLORS.INTERCEPT, label: `(0, ${b})` }]
          : [];
      }
      case 'slope-point': {
        const x = Number(inputs.point_x ?? config.point.x);
        const y = Number(inputs.point_y ?? config.point.y);
        return Number.isFinite(x) && Number.isFinite(y)
          ? [{ x, y, color: GAME_CONFIG.ANCHOR_COLORS.PRIMARY, label: `(${x}, ${y})` }]
          : [];
      }
      case 'two-points': {
        const points: AnchorPoint[] = [];
        const p1x = Number(inputs.p1_x ?? config.p1.x);
        const p1y = Number(inputs.p1_y ?? config.p1.y);
        const p2x = Number(inputs.p2_x ?? config.p2.x);
        const p2y = Number(inputs.p2_y ?? config.p2.y);

        if (Number.isFinite(p1x) && Number.isFinite(p1y)) {
          points.push({ x: p1x, y: p1y, color: GAME_CONFIG.ANCHOR_COLORS.PRIMARY, label: `P(${p1x}, ${p1y})` });
        }
        if (Number.isFinite(p2x) && Number.isFinite(p2y)) {
          points.push({ x: p2x, y: p2y, color: GAME_CONFIG.ANCHOR_COLORS.SECONDARY, label: `Q(${p2x}, ${p2y})` });
        }
        return points;
      }
    }
  }

  return [];
}