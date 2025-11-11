/**
 * Extract playbook content from trajectory between PLAYBOOK_BEGIN and PLAYBOOK_END markers.
 *
 * The markers are in the format: **PLAYBOOK_BEGIN** ... **PLAYBOOK_END**
 * Returns the content between the markers, or "(None)" if not found.
 */
export function extractPlaybookFromTrajectory(trajectory: string): string {
  const beginMarker = '**PLAYBOOK_BEGIN**';
  const endMarker = '**PLAYBOOK_END**';

  const beginIdx = trajectory.indexOf(beginMarker);
  if (beginIdx === -1) {
    return '(None)';
  }

  // Move past the marker
  const contentStart = beginIdx + beginMarker.length;

  const endIdx = trajectory.indexOf(endMarker, contentStart);
  if (endIdx === -1) {
    return '(None)';
  }

  // Extract content and strip whitespace
  const playbookContent = trajectory.slice(contentStart, endIdx).trim();
  return playbookContent || '(None)';
}
