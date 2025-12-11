import { Switch } from '@/components/ui/switch';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getCurrentUserWithFallback } from '@/utils/userUtils';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

// Define the notification settings interface
interface NotificationSettings {
  testPlan: boolean;
  testRunSummary: boolean;
  companyNewsletter: boolean;
  productUpdates: boolean;
}

// Define the API response data interface (includes userId from API)
interface NotificationResponseData {
  userId: string;
  testPlan: boolean;
  testRunSummary: boolean;
  companyNewsletter: boolean;
  productUpdates: boolean;
}

// Define the API response interface
interface NotificationResponse {
  success: boolean;
  message: string;
  data?: NotificationResponseData;
}

// Define the notification items with mapping to API fields
const notifications = [
  {
    id: 'testPlan',
    title: 'Test Plan',
    description: 'Notify me when someone assign me Test Plan',
    apiField: 'testPlan' as keyof NotificationSettings,
  },
  {
    id: 'testRunSummary',
    title: 'Test Run (Weekly Summary)',
    description: 'Weekly Test Run Summary',
    apiField: 'testRunSummary' as keyof NotificationSettings,
  },
  {
    id: 'companyNewsletter',
    title: 'Company Newsletter',
    description: 'Monthly updates about TestCopilot',
    apiField: 'companyNewsletter' as keyof NotificationSettings,
  },
  {
    id: 'productUpdates',
    title: 'Product Updates',
    description: 'Send me product updates when available.',
    apiField: 'productUpdates' as keyof NotificationSettings,
  },
];

export default function NotificationSettings() {
  const [isLoading, setIsLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [settings, setSettings] = useState<NotificationSettings>({
    testPlan: false,
    testRunSummary: false,
    companyNewsletter: false,
    productUpdates: false,
  });
  const [savingStates, setSavingStates] = useState<
    Record<keyof NotificationSettings, boolean>
  >({
    testPlan: false,
    testRunSummary: false,
    companyNewsletter: false,
    productUpdates: false,
  });

  // Fetch user data and notification settings on component mount
  useEffect(() => {
    const initializeSettings = async () => {
      try {
        const userDetails = await getCurrentUserWithFallback();

        if (!userDetails?._id) {
          toast.error('User not found');
          setIsLoading(false);
          return;
        }

        setUserId(userDetails._id);

        // Try to fetch existing notification settings
        // Note: If there's no GET endpoint, we'll use default values
        try {
          const response = await closeApiRequest<NotificationResponse>({
            method: 'get',
            url: `/api/v1/userNotification/get/${userDetails._id}`,
            headers: { 'Content-Type': 'application/json' },
          });

          if (response.success && response.data) {
            // Extract only the notification settings (exclude userId)
            const notificationSettings: NotificationSettings = {
              testPlan: response.data.testPlan,
              testRunSummary: response.data.testRunSummary,
              companyNewsletter: response.data.companyNewsletter,
              productUpdates: response.data.productUpdates,
            };
            setSettings(notificationSettings);
          }
        } catch (error: unknown) {
          // If GET endpoint doesn't exist or returns error, use default settings
          console.log(
            'No existing notification settings found, using defaults:',
            error
          );
          // Keep default settings that were already initialized
        }
      } catch (error) {
        console.error('Error initializing notification settings:', error);
        toast.error('Failed to load notification settings');
      } finally {
        setIsLoading(false);
      }
    };

    initializeSettings();
  }, []);

  // Handle switch toggle with instant API update
  const handleToggle = async (
    apiField: keyof NotificationSettings,
    checked: boolean
  ) => {
    if (!userId) {
      toast.error('User ID not found');
      return;
    }

    // Set loading state for this specific switch
    setSavingStates((prev) => ({
      ...prev,
      [apiField]: true,
    }));

    // Optimistically update the UI
    const previousValue = settings[apiField];
    setSettings((prev) => ({
      ...prev,
      [apiField]: checked,
    }));

    try {
      // Create the updated settings object
      const updatedSettings = {
        ...settings,
        [apiField]: checked,
      };

      const response = await closeApiRequest<NotificationResponse>({
        method: 'post',
        url: `/api/v1/userNotification/create/${userId}`,
        headers: { 'Content-Type': 'application/json' },
        data: updatedSettings,
      });

      if (response.success) {
        // Show success toast (optional - you can remove this if you prefer silent updates)
        toast.success('Notification setting updated');
      } else {
        // Revert the change if API failed
        setSettings((prev) => ({
          ...prev,
          [apiField]: previousValue,
        }));
        toast.error(
          response.message || 'Failed to update notification setting'
        );
      }
    } catch (error) {
      // Revert the change if API failed
      setSettings((prev) => ({
        ...prev,
        [apiField]: previousValue,
      }));
      console.error('Error updating notification setting:', error);
      toast.error('An error occurred while updating notification setting');
    } finally {
      // Remove loading state for this specific switch
      setSavingStates((prev) => ({
        ...prev,
        [apiField]: false,
      }));
    }
  };

  // Don't show separate loading screen to prevent flickering

  return (
    <div className="w-full px-6">
      <div className="rounded-2xl border border-gray-200 p-8 shadow-sm bg-white w-full">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Notification Settings
          </h2>
          <p className="text-gray-500 text-sm">
            Setup communications and alerts for your activities
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12 transition-all duration-300">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in-50 slide-in-from-bottom-2 duration-500">
            {notifications.map((item, index) => (
              <div
                key={item.id}
                className="flex items-start gap-2 p-3 rounded-lg hover:bg-gray-50 transition-all duration-300 ease-out animate-in slide-in-from-bottom-2 fade-in-0"
                style={{
                  animationDelay: `${index * 100}ms`,
                  animationFillMode: 'both',
                }}
              >
                <Switch
                  id={item.id}
                  checked={settings[item.apiField]}
                  onCheckedChange={(checked) =>
                    handleToggle(item.apiField, checked)
                  }
                  className="mt-1 flex-shrink-0 transition-all duration-200"
                  disabled={savingStates[item.apiField]}
                />
                {savingStates[item.apiField] && (
                  <Loader2 className="h-4 w-4 animate-spin text-purple-600 mt-1 ml-2 transition-opacity duration-200" />
                )}
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor={item.id}
                    className="text-base font-medium text-gray-900 cursor-pointer block mb-1 transition-colors duration-200"
                  >
                    {item.title}
                  </label>
                  <p className="text-sm text-gray-500 leading-relaxed transition-colors duration-200">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
