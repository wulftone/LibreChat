import { QueryKeys, MutationKeys, dataService } from 'librechat-data-provider';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import type {
  UseQueryOptions,
  UseMutationOptions,
  QueryObserverResult,
} from '@tanstack/react-query';

export type UpdateUserLocationResponse = { success: boolean; location: string };

export const useGetUserLocationQuery = (): QueryObserverResult<{ location: string }> => {
  return useQuery([QueryKeys.userLocation], async () => {
    const user = await dataService.getUser();
    return { location: user?.personalization?.location ?? '' };
  });
};

export const useUpdateUserLocationMutation = (
  options?: UseMutationOptions<UpdateUserLocationResponse, Error, string>,
) => {
  const queryClient = useQueryClient();
  return useMutation<UpdateUserLocationResponse, Error, string>(
    [MutationKeys.updateUserLocation],
    (location: string) => dataService.updateUserLocation(location),
    {
      ...options,
      onSuccess: (...params) => {
        queryClient.invalidateQueries([QueryKeys.user]);
        queryClient.invalidateQueries([QueryKeys.userLocation]);
        options?.onSuccess?.(...params);
      },
    },
  );
};
