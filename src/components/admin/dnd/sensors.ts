"use client";

import { useSensor, useSensors, PointerSensor, TouchSensor, KeyboardSensor } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";

/**
 * Shared pointer + touch + keyboard sensor setup for admin sortable lists.
 * - PointerSensor needs a small drag distance so row controls (switches,
 *   buttons) still receive clicks.
 * - TouchSensor uses a short press-and-hold so scrolling on mobile does not
 *   start a drag.
 * - KeyboardSensor lets keyboard users reorder with Space + arrows.
 */
export function useSortSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 10 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
}
