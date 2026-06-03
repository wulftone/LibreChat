import { PermissionTypes, Permissions } from 'librechat-data-provider';
import useHasAccess from './Roles/useHasAccess';

export default function usePersonalizationAccess() {
  const hasMemoryOptOut = useHasAccess({
    permissionType: PermissionTypes.MEMORIES,
    permission: Permissions.OPT_OUT,
  });

  // Location does not require a special permission — only JWT auth.
  // Always show the Personalization tab when the user is authenticated.
  const hasAnyPersonalizationFeature = true;

  return {
    hasMemoryOptOut,
    hasAnyPersonalizationFeature,
  };
}
