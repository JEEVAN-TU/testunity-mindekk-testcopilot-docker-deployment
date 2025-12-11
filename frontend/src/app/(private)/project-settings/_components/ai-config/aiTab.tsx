import { useState, useEffect } from 'react';
import { openApiRequest } from '@/utils/api-resolver/api';
import { getCurrentProjectId } from '@/utils/userUtils';
import { toast } from 'sonner';
import { Eye, EyeOff, Plus, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Cookies from 'js-cookie';

// Available LLM Models
const LLM_MODELS = [
  { value: 'gpt-4o', label: 'GPT-4o (OpenAI)', provider: 'openai' },
  { value: 'gpt-4-turbo', label: 'GPT-4 Turbo (OpenAI)', provider: 'openai' },
  { value: 'gpt-4', label: 'GPT-4 (OpenAI)', provider: 'openai' },
  {
    value: 'gpt-3.5-turbo',
    label: 'GPT-3.5 Turbo (OpenAI)',
    provider: 'openai',
  },
  {
    value: 'claude-3-5-sonnet',
    label: 'Claude 3.5 Sonnet (Anthropic)',
    provider: 'anthropic',
  },
  {
    value: 'claude-3-opus',
    label: 'Claude 3 Opus (Anthropic)',
    provider: 'anthropic',
  },
  {
    value: 'claude-3-sonnet',
    label: 'Claude 3 Sonnet (Anthropic)',
    provider: 'anthropic',
  },
  {
    value: 'claude-3-haiku',
    label: 'Claude 3 Haiku (Anthropic)',
    provider: 'anthropic',
  },
  {
    value: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro (Google) - Recommended',
    provider: 'google',
  },
  {
    value: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash (Google) - Fast',
    provider: 'google',
  },
  {
    value: 'gemini-pro-latest',
    label: 'Gemini Pro Latest (Google)',
    provider: 'google',
  },
  {
    value: 'gemini-flash-latest',
    label: 'Gemini Flash Latest (Google)',
    provider: 'google',
  },
  {
    value: 'gemini-2.0-flash',
    label: 'Gemini 2.0 Flash (Google)',
    provider: 'google',
  },
  // Legacy model names (mapped to new models in backend)
  {
    value: 'gemini-1.5-pro',
    label: 'Gemini 1.5 Pro (Google) - Legacy',
    provider: 'google',
  },
  {
    value: 'gemini-1.5-flash',
    label: 'Gemini 1.5 Flash (Google) - Legacy',
    provider: 'google',
  },
  {
    value: 'gemini-1.0-pro',
    label: 'Gemini 1.0 Pro (Google) - Legacy',
    provider: 'google',
  },
];

const DETAIL_LEVELS = [
  { value: 'basic', label: 'Basic', description: '3-5 test cases' },
  {
    value: 'comprehensive',
    label: 'Comprehensive',
    description: '8-12 test cases',
  },
  { value: 'detailed', label: 'Detailed', description: '15-20 test cases' },
];

type ApiKey = {
  id: string;
  provider: string;
  key: string;
  createdAt: string;
};

const AIConfigForm = () => {
  const [detailLevel, setDetailLevel] = useState('detailed');
  const [llmModel, setLlmModel] = useState('gemini-1.5-pro');
  const [testCaseTypes, setTestCaseTypes] = useState<string[]>([
    'Functional',
    'Security',
  ]);
  const [aboutProject, setAboutProject] = useState('');
  const [autoReview, setAutoReview] = useState(true);
  const [checkerModel, setCheckerModel] = useState('gemini-1.5-pro');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // API Key Management
  const [showApiKeySection, setShowApiKeySection] = useState(false);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [newApiKey, setNewApiKey] = useState({ provider: '', key: '' });
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  // Load configuration on mount
  useEffect(() => {
    loadConfiguration();
  }, []);

  const loadConfiguration = async () => {
    const projectId = getCurrentProjectId();
    if (!projectId) return;

    setIsLoading(true);
    try {
      const response = await openApiRequest<{
        success: boolean;
        data: {
          detailLevel: string;
          llmModel: string;
          testCaseTypes: string[];
          aboutProject: string;
          autoReview: boolean;
          checkerModel: string;
          apiKeys?: ApiKey[];
        };
      }>({
        method: 'get',
        url: `api/v1/project/${projectId}/ai-configuration`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response.data.success) {
        const config = response.data.data;
        console.log('Loaded config from backend:', config);
        console.log('apiKeys from backend:', config.apiKeys);

        setDetailLevel(config.detailLevel || 'detailed');
        setLlmModel(config.llmModel || 'gemini-1.5-pro');
        setTestCaseTypes(config.testCaseTypes || ['Functional', 'Security']);
        setAboutProject(config.aboutProject || '');
        setAutoReview(config.autoReview ?? true);
        setCheckerModel(config.checkerModel || 'gemini-1.5-pro');

        // Transform backend apiKeys object to array format for UI
        const apiKeysArray: ApiKey[] = [];
        if (config.apiKeys && typeof config.apiKeys === 'object') {
          console.log('Transforming apiKeys object to array...');
          Object.entries(config.apiKeys).forEach(([provider, key]) => {
            if (key) {
              apiKeysArray.push({
                id: `${provider}-${Date.now()}`,
                provider: provider.charAt(0).toUpperCase() + provider.slice(1), // Capitalize
                key: String(key),
                createdAt: new Date().toISOString(),
              });
            }
          });
        }
        console.log('Transformed apiKeys array:', apiKeysArray);
        setApiKeys(apiKeysArray);
      }
    } catch (error) {
      console.error('Error loading configuration:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckboxChange = (type: string) => {
    if (testCaseTypes.includes(type)) {
      setTestCaseTypes(testCaseTypes.filter((t) => t !== type));
    } else {
      setTestCaseTypes([...testCaseTypes, type]);
    }
  };

  const handleSave = async () => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      toast.error('No project selected');
      return;
    }

    setIsSaving(true);
    try {
      // Get user ID from cookies
      const userCookie = Cookies.get('user');
      let userId = null;
      if (userCookie) {
        try {
          const user = JSON.parse(userCookie);
          userId = user._id || user.userId;
        } catch (e) {
          console.error('Failed to parse user cookie:', e);
        }
      }

      // Transform apiKeys array to object format expected by backend
      console.log('Current apiKeys state before transform:', apiKeys);
      const apiKeysObject: Record<string, string> = {};
      apiKeys.forEach((apiKey) => {
        const provider = apiKey.provider.toLowerCase();
        apiKeysObject[provider] = apiKey.key;
      });
      console.log('Transformed apiKeys object:', apiKeysObject);

      const payload = {
        userId,
        detailLevel,
        llmModel,
        testCaseTypes,
        aboutProject,
        autoReview,
        checkerModel,
        apiKeys: apiKeysObject, // Send as object {openai: "key", anthropic: "key", google: "key"}
      };
      console.log('Sending payload to backend:', {
        ...payload,
        apiKeys: Object.keys(apiKeysObject),
      });

      const response = await openApiRequest<{
        success: boolean;
        message: string;
      }>({
        method: 'post',
        url: `api/v1/project/${projectId}/ai-configuration`,
        data: payload,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response.data.success) {
        toast.success('AI Configuration saved successfully!');
      } else {
        toast.error(response?.data?.message || 'Failed to save configuration');
      }
    } catch (error) {
      console.error('Error saving configuration:', error);
      toast.error('Error saving configuration');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    loadConfiguration();
    toast.info('Changes discarded');
  };

  const handleAddApiKey = () => {
    if (!newApiKey.provider || !newApiKey.key) {
      toast.warning('Please select provider and enter API key');
      return;
    }

    const newKey: ApiKey = {
      id: Date.now().toString(),
      provider: newApiKey.provider,
      key: newApiKey.key,
      createdAt: new Date().toISOString(),
    };

    const updatedKeys = [...apiKeys, newKey];
    console.log('Adding API key:', newKey);
    console.log('Updated apiKeys array:', updatedKeys);
    setApiKeys(updatedKeys);
    setNewApiKey({ provider: '', key: '' });
    toast.success('API Key added');
  };

  const handleRemoveApiKey = (id: string) => {
    setApiKeys(apiKeys.filter((key) => key.id !== id));
    toast.success('API Key removed');
  };

  const toggleKeyVisibility = (id: string) => {
    setShowKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '••••••••';
    return key.substring(0, 4) + '••••••••' + key.substring(key.length - 4);
  };

  if (isLoading) {
    return (
      <div className="pt-0.5 px-2 pb-2">
        <div className="w-full mx-auto bg-white p-6 rounded-lg shadow border border-gray-200 flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-purple-600 border-t-transparent"></div>
            <p className="mt-3 text-gray-600">Loading configuration...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-0.5 px-2 pb-2">
      <div className="w-full mx-auto bg-white p-6 rounded-lg shadow border border-gray-200 flex justify-center">
        <div className="w-xl">
          <h2 className="text-lg font-semibold mb-1">AI Configuration</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Setup your AI configuration for generating Test Cases
          </p>

          {/* Detail Level and LLM Model */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-xs font-medium block mb-1">
                Detail Level
              </label>
              <div className="relative">
                <select
                  value={detailLevel}
                  onChange={(e) => setDetailLevel(e.target.value)}
                  className="w-full border rounded-lg appearance-none px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-200"
                >
                  {DETAIL_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.label} ({level.description})
                    </option>
                  ))}
                </select>
                <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none">
                  <svg
                    className="w-4 h-4 text-[#A4A7AE]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </span>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">
                LLM Model
              </label>
              <div className="relative">
                <select
                  value={llmModel}
                  onChange={(e) => setLlmModel(e.target.value)}
                  className="w-full border rounded-lg appearance-none px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-200"
                >
                  {LLM_MODELS.map((model) => (
                    <option key={model.value} value={model.value}>
                      {model.label}
                    </option>
                  ))}
                </select>
                <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none">
                  <svg
                    className="w-4 h-4 text-[#A4A7AE]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </span>
              </div>
            </div>
          </div>

          {/* Test case type */}
          <label className="text-xs font-medium block mb-1">
            Test Case Type
          </label>
          <div className="px-[14px] py-[10px] grid grid-cols-3 gap-2 mb-4 border-1 border-[#D5D7DA] shadow-[0px_1px_2px_0px_var(--ColorsEffectsShadowsshadow-xs)] rounded-lg">
            {[
              'Functional',
              'UI UX',
              'Accessibility',
              'Performance',
              'Security',
              'Integration',
            ].map((type) => {
              const isChecked = testCaseTypes.includes(type);

              return (
                <label
                  key={type}
                  className="flex items-center space-x-2 cursor-pointer select-none"
                >
                  <span
                    className={`w-4 h-4 rounded border border-gray-300 flex items-center justify-center
            ${isChecked ? 'bg-[#7F56D9] border-[#7F56D9]' : 'bg-white border-[#D5D7DA]'}`}
                  >
                    {isChecked && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </span>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleCheckboxChange(type)}
                    className="hidden"
                  />
                  <span className="text-sm">{type}</span>
                </label>
              );
            })}
          </div>

          <>
            {/* About project */}
            <label className="text-xs font-medium block mb-1">
              About Project
            </label>
            <textarea
              value={aboutProject}
              onChange={(e) => setAboutProject(e.target.value)}
              placeholder="Write about project"
              className="w-full text-sm border rounded-lg px-3 py-2 mb-4 resize-none focus:outline-none focus:ring-2 focus:ring-purple-200"
              rows={3}
            />
          </>

          {/* Review */}
          <div
            className="border-1 border-[#D5D7DA] rounded-lg p-3 bg-[#F5F5F5] mb-4 shadow-[0px_1px_2px_0px_var(--ColorsEffectsShadowsshadow-xs)];
"
          >
            <label className="flex items-center space-x-2 cursor-pointer select-none">
              <span
                className={`w-4 h-4 rounded border border-gray-300 flex items-center justify-center
      ${autoReview ? 'bg-[#7F56D9] border-[#7F56D9]' : 'bg-white border-[#D5D7DA]'}`}
              >
                {autoReview && (
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </span>
              <input
                type="checkbox"
                checked={autoReview}
                onChange={() => setAutoReview(!autoReview)}
                className="hidden"
              />
              <span className="text-sm">
                Enable Auto-Review (Quality Assurance)
              </span>
            </label>

            <div className="mt-3">
              <label className="text-xs font-medium block mb-1">
                Checker Model (Optional)
              </label>
              <div className="relative">
                <select
                  value={checkerModel}
                  onChange={(e) => setCheckerModel(e.target.value)}
                  className="w-full border rounded-lg appearance-none px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-200"
                >
                  {LLM_MODELS.map((model) => (
                    <option key={model.value} value={model.value}>
                      {model.label}
                    </option>
                  ))}
                </select>

                <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none">
                  <svg
                    className="w-4 h-4 text-[#A4A7AE]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                *It takes 2–4 minutes to review.
              </p>
            </div>
          </div>

          {/* API Key Management */}
          <div className="mt-6 border border-gray-200 rounded-lg p-4 bg-gray-50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">LLM API Keys</h3>
              <button
                onClick={() => setShowApiKeySection(!showApiKeySection)}
                className="text-sm text-purple-600 hover:text-purple-700 font-medium"
              >
                {showApiKeySection ? 'Hide' : 'Manage Keys'}
              </button>
            </div>

            {showApiKeySection && (
              <div className="space-y-4">
                {/* Add New API Key */}
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="text-xs font-semibold mb-3">
                    Add New API Key
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-gray-600 block mb-1">
                        Provider
                      </label>
                      <select
                        value={newApiKey.provider}
                        onChange={(e) =>
                          setNewApiKey({
                            ...newApiKey,
                            provider: e.target.value,
                          })
                        }
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                      >
                        <option value="">Select Provider</option>
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic (Claude)</option>
                        <option value="google">Google (Gemini)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600 block mb-1">
                        API Key
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          value={newApiKey.key}
                          onChange={(e) =>
                            setNewApiKey({ ...newApiKey, key: e.target.value })
                          }
                          placeholder="Enter API key"
                          className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm"
                        />
                        <button
                          onClick={handleAddApiKey}
                          className="p-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Existing API Keys */}
                {apiKeys.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold mb-2">
                      Saved API Keys
                    </h4>
                    {apiKeys.map((apiKey) => (
                      <div
                        key={apiKey.id}
                        className="bg-white rounded-md p-3 border border-gray-200 flex items-center justify-between"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-purple-600 uppercase">
                              {apiKey.provider}
                            </span>
                            <span className="text-xs text-gray-500">
                              Added{' '}
                              {new Date(apiKey.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="text-xs font-mono text-gray-700">
                              {showKeys[apiKey.id]
                                ? apiKey.key
                                : maskApiKey(apiKey.key)}
                            </code>
                            <button
                              onClick={() => toggleKeyVisibility(apiKey.id)}
                              className="text-gray-500 hover:text-gray-700"
                            >
                              {showKeys[apiKey.id] ? (
                                <EyeOff className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                            </button>
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveApiKey(apiKey.id)}
                          className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-xs text-gray-500 mt-2">
                  💡 Add your API keys to use different LLM providers. Keys are
                  encrypted and stored securely.
                </p>
              </div>
            )}
          </div>

          {/* buttons */}
          <div className="space-y-2 mt-6">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              variant="secondary"
              className="w-full"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
            <div className="text-center">
              <Button
                onClick={handleCancel}
                variant="link"
                className="text-sm"
                disabled={isSaving}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIConfigForm;
