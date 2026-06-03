import { useState, useEffect } from 'react';
import { Switch, Input, useToastContext } from '@librechat/client';
import { useGetUserQuery, useUpdateMemoryPreferencesMutation, useUpdateUserLocationMutation } from '~/data-provider';
import { useLocalize } from '~/hooks';
import { useGeolocation } from '~/hooks/useGeolocation';

interface PersonalizationProps {
  hasMemoryOptOut: boolean;
  hasAnyPersonalizationFeature: boolean;
}

export default function Personalization({
  hasMemoryOptOut,
  hasAnyPersonalizationFeature,
}: PersonalizationProps) {
  const localize = useLocalize();
  const { showToast } = useToastContext();
  const { data: user } = useGetUserQuery();
  const [referenceSavedMemories, setReferenceSavedMemories] = useState(true);
  const [manualLocation, setManualLocation] = useState('');

  const updateMemoryPreferencesMutation = useUpdateMemoryPreferencesMutation({
    onSuccess: () => {
      showToast({
        message: localize('com_ui_preferences_updated'),
        status: 'success',
      });
    },
    onError: () => {
      showToast({
        message: localize('com_ui_error_updating_preferences'),
        status: 'error',
      });
      // Revert the toggle on error
      setReferenceSavedMemories((prev) => !prev);
    },
  });

  // Initialize state from user data
  useEffect(() => {
    if (user?.personalization?.memories !== undefined) {
      setReferenceSavedMemories(user.personalization.memories);
    }
  }, [user?.personalization?.memories]);

  const handleMemoryToggle = (checked: boolean) => {
    setReferenceSavedMemories(checked);
    updateMemoryPreferencesMutation.mutate({ memories: checked });
  };

  const { location: geoloc, loading: geolocLoading, error: geolocError, fetchLocation, setLocation, clearLocation } = useGeolocation();
  const updateLocationMutation = useUpdateUserLocationMutation({
    onSuccess: () => {
      showToast({
        message: localize('com_ui_preferences_updated'),
        status: 'success',
      });
    },
    onError: () => {
      showToast({
        message: localize('com_ui_error_updating_preferences'),
        status: 'error',
      });
    },
  });

  const currentLocation = geoloc ?? user?.personalization?.location ?? '';

  const handleAutoDetect = async () => {
    const city = await fetchLocation();
    if (city && !geolocError) {
      updateLocationMutation.mutate(city);
    }
  };

  const handleManualSave = () => {
    if (manualLocation.trim()) {
      updateLocationMutation.mutate(manualLocation.trim());
      setLocation(manualLocation.trim());
    }
  };

  const handleClear = () => {
    clearLocation();
    setManualLocation('');
    updateLocationMutation.mutate('');
  };

  if (!hasAnyPersonalizationFeature) {
    return (
      <div className="flex flex-col gap-3 text-sm text-text-primary">
        <div className="text-text-secondary">{localize('com_ui_no_personalization_available')}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-sm text-text-primary">
      {/* Memory Settings Section */}
      {hasMemoryOptOut && (
        <>
          <div className="border-b border-border-medium pb-3">
            <div className="text-base font-semibold">{localize('com_ui_memory')}</div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div id="reference-saved-memories-label" className="flex items-center gap-2">
                {localize('com_ui_reference_saved_memories')}
              </div>
              <div
                id="reference-saved-memories-description"
                className="mt-1 text-xs text-text-secondary"
              >
                {localize('com_ui_reference_saved_memories_description')}
              </div>
            </div>
            <Switch
              checked={referenceSavedMemories}
              onCheckedChange={handleMemoryToggle}
              disabled={updateMemoryPreferencesMutation.isLoading}
              aria-labelledby="reference-saved-memories-label"
              aria-describedby="reference-saved-memories-description"
            />
          </div>
        </>
      )}

      {hasAnyPersonalizationFeature && (
        <>
          <div className="border-b border-border-medium pt-3">
            <div className="text-base font-semibold">{localize('com_ui_location')}</div>
            <div className="mt-1 text-xs text-text-secondary">
              {localize('com_ui_location_description')}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              {currentLocation ? (
                <div className="flex-1 text-sm">{currentLocation}</div>
              ) : (
                <div className="flex-1 text-sm text-text-secondary">
                  {localize('com_ui_location_not_set')}
                </div>
              )}
              {currentLocation && (
                <button
                  type="button"
                  className="text-xs text-text-secondary hover:text-text-primary"
                  onClick={handleClear}
                  aria-label={localize('com_ui_clear_location')}
                >
                  {localize('com_ui_clear_location')}
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-primary text-xs"
                onClick={handleAutoDetect}
                disabled={geolocLoading || updateLocationMutation.isLoading}
                aria-label={localize('com_ui_check_location')}
              >
                {geolocLoading ? localize('com_ui_checking_location') : localize('com_ui_check_location')}
              </button>

              {(geolocError || !currentLocation) && (
                <div className="flex-1 flex gap-2">
                  <Input
                    type="text"
                    className="flex-1"
                    placeholder={localize('com_ui_set_location')}
                    value={manualLocation}
                    onChange={(e) => setManualLocation(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleManualSave();
                      }
                    }}
                    aria-label={localize('com_ui_set_location')}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary text-xs"
                    onClick={handleManualSave}
                    disabled={updateLocationMutation.isLoading || !manualLocation.trim()}
                    aria-label={localize('com_ui_set_location')}
                  >
                    {localize('com_ui_set_location')}
                  </button>
                </div>
              )}
            </div>

            {geolocError && (
              <div className="text-xs text-text-secondary">{localize(geolocError === 'Location permission denied.' ? 'com_ui_permission_denied' : geolocError)}</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
