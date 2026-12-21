import { state, untrack } from 'elii';

export const compassActive = state(false);
export const compassAngle = state(0);

/**
 * 角度を [0, 360) へ正規化する。
 *
 * @param {number} deg
 */
export function normalizeAngle(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * 現在角度から目標角度へ最短経路で連続回転する角度を返す（359°↔0° で逆回転しない）。
 *
 * @param {number} current
 * @param {number} target
 */
export function unwrapAngle(current, target) {
  return current + ((((target - current) % 360) + 540) % 360) - 180;
}

/**
 * DeviceOrientationEvent から真北基準の時計回り方位角 [0, 360) を取り出す。
 * 画面の上辺が北を向くとき 0、東を向くとき 90。絶対方位が得られない場合は null。
 *
 * - iPhone / Android: センサー基準辺と screen.orientation.angle の基準が一致するため `+ screenAngle`
 * - iPad（webkitCompassHeading あり ＆ natural が横）: webkitCompassHeading は常に portrait-primary 基準、
 *   かつ iPadOS の screen.orientation.angle は右回し増加（portrait-primary=90）のため `+ (90 - screenAngle)`
 *
 * @param {{
 *   alpha?: number | null,
 *   absolute?: boolean,
 *   webkitCompassHeading?: number,
 *   webkitCompassAccuracy?: number,
 * }} event
 * @param {Pick<ScreenOrientation, 'angle' | 'type'>} [orientation]
 * @returns {number | null}
 */
export function extractCompassHeading(event, orientation) {
  if (!orientation || (event.webkitCompassAccuracy ?? 0) < 0) return null;
  let alpha = event.absolute && event.alpha;
  let angle = orientation.angle;
  if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
    alpha = 360 - event.webkitCompassHeading;
    const isLandscapeNatural = orientation.type.startsWith('portrait') ? angle % 180 === 90 : angle % 180 === 0;
    if (isLandscapeNatural) angle = 90 - angle;
  }
  if (typeof alpha === 'number' && Number.isFinite(alpha)) {
    return normalizeAngle(360 - alpha + angle);
  }
  return null;
}

let baseRotation = 0;

/** @param {Event} event */
const onOrientation = (event) => {
  const heading = extractCompassHeading(
    /** @type {Parameters<typeof extractCompassHeading>[0]} */ (/** @type {unknown} */ (event)),
    screen.orientation,
  );
  if (heading == null) return;
  compassAngle.set(
    unwrapAngle(
      untrack(() => compassAngle.get()),
      -heading - baseRotation,
    ),
  );
};

/**
 * コンパスステッカーの実動作 ON / OFF を切り替える。
 *
 * @param {number} [baseRot]
 */
export async function toggleCompass(baseRot = 0) {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return;
  const eventName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  if (untrack(() => compassActive.get())) {
    window.removeEventListener(eventName, onOrientation);
    compassActive.set(false);
    compassAngle.set(
      unwrapAngle(
        untrack(() => compassAngle.get()),
        0,
      ),
    );
    return;
  }

  const ctor = /** @type {{ requestPermission?: () => Promise<string> }} */ (/** @type {unknown} */ (DeviceOrientationEvent));
  if (typeof ctor.requestPermission === 'function') {
    try {
      if ((await ctor.requestPermission()) !== 'granted') return;
    } catch {
      return;
    }
  }

  baseRotation = baseRot;
  compassActive.set(true);
  window.addEventListener(eventName, onOrientation);
}
