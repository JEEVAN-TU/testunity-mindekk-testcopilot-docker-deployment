import IntegrationCard from './integrationCard';

export default function IntegrationsPage() {
  return (
    <div className="grid grid-cols-3 gap-4">
      <IntegrationCard
        title="Jira (XRay export)"
        description="Jira integration allow you to export your Test Cases to Xray & other (Coming soon)"
        badge="XRAY"
        badgeIcon="/icon/zig-zag-icon.svg"
        imageSrc="/icon/jira-icon.svg" // Optional image source
      />
      <IntegrationCard
        title="Microsoft Excel"
        description="You can easily download and export your Test Cases in Microsoft Excel format"
        preIntegrated
        imageSrc="/icon/excel-icon.svg" // Optional image source
      />
      <IntegrationCard
        title="Figma"
        description="Figma Design can be easily translate into well written Test Cases using AI"
        preIntegrated
        imageSrc="/icon/figma-icon.svg" // Optional image source
      />
      <IntegrationCard
        title="Jira (XRay export)"
        description="Jira integration allow you to export your Test Cases to Xray & other (Coming soon)"
        badge="XRAY"
        badgeIcon="/icon/zig-zag-icon.svg"
        imageSrc="/icon/jira-icon.svg" // Optional image source
      />
    </div>
  );
}
