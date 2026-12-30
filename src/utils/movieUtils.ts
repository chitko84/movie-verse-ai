/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Sanitizes a string to be used as a Firestore document ID.
 * IDs must match '^[a-zA-Z0-9_\\-]+$'
 */
export function sanitizeMovieId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // Replace non-alphanumeric with hyphens
    .replace(/^-+|-+$/g, '')    // Remove leading/trailing hyphens
    .slice(0, 128);             // Limit length
}
