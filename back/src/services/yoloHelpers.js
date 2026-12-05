// Map of indoor objects that can pose a navigation/trip/collision hazard to blind people
export const OBJECT_HEIGHTS = {
  // Structure & Architectural Hazards
  stairs: 2.0,
  staircase: 2.0,
  steps: 1.0,
  door: 2.0,
  doorway: 2.0,
  window: 1.2,

  // Furniture & Large Obstacles
  chair: 0.8,
  stool: 0.6,
  couch: 0.85,
  sofa: 0.85,
  bed: 0.6,
  'dining table': 0.75,
  table: 0.75,
  desk: 0.75,
  refrigerator: 1.75,
  fridge: 1.75,
  toilet: 0.8,
  sink: 0.85,
  oven: 0.85,
  microwave: 0.35,

  // Electronics (large TVs can be bumped/damaged)
  tv: 0.5,

  // Dynamic Obstacles
  person: 1.7,
};

export const DEFAULT_HEIGHT = 1.0; // meters

/**
 * Calculates angle, cardinal direction, and real-world distance (in meters) to an object.
 *
 * bbox format: [xmin, ymin, width, height]
 */
export function getAngleDirectionAndDistance(bbox, frameWidth, label, focalLength = 640) {
  const x = bbox[0];
  const w = bbox[2];
  const centerX = x + w / 2;

  // Calculate angle relative to center (-50 to +50 degrees)
  const normalized = centerX / frameWidth - 0.5;
  const angle = normalized * 100;

  // Determine direction
  let direction;
  if (angle < -40) direction = 'WNW';
  else if (angle < -20) direction = 'NW';
  else if (angle < -5) direction = 'NNW';
  else if (angle < 5) direction = 'N';
  else if (angle < 20) direction = 'NNE';
  else if (angle < 40) direction = 'NE';
  else direction = 'ENE';

  // Estimate distance: distance = (real_height * focal_length) / pixel_height
  // bbox[3] is the height of the bounding box in pixels (pixel_height)
  const pixelHeight = bbox[3];
  const realHeight = Object.prototype.hasOwnProperty.call(OBJECT_HEIGHTS, label)
    ? OBJECT_HEIGHTS[label]
    : DEFAULT_HEIGHT;

  let distance;
  if (pixelHeight > 0) {
    distance = (realHeight * focalLength) / pixelHeight;
  } else {
    distance = 0.0;
  }

  return { angle, distance, direction };
}
