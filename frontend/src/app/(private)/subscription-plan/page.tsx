import { Button } from '@/components/ui/button';
import { ArrowLeftIcon, Check, X } from 'lucide-react';

const plans = [
  {
    title: 'Free',
    price: '$0',
    features: [
      { label: 'Unlimited Test Cases', included: true },
      { label: 'All Integrations (Current + Future)', included: true },
      { label: 'Advanced AI Test Generation', included: false },
      { label: 'Team Collaboration (up to 5 members)', included: false },
      { label: 'Priority Support & Updates', included: false },
    ],
    buttonText: 'Change to Free Plan',
    isActive: false,
  },
  {
    title: 'Premium',
    price: '$12',
    features: [
      { label: 'Unlimited Test Cases', included: true },
      { label: 'All Integrations (Current + Future)', included: true },
      { label: 'Advanced AI Test Generation', included: true },
      { label: 'Team Collaboration (up to 5 members)', included: true },
      { label: 'Priority Support & Updates', included: true },
    ],
    buttonText: 'Change to Pro Plan',
    isActive: false,
  },
  {
    title: 'Lifetime',
    price: '$100',
    features: [
      { label: 'Unlimited Test Cases', included: true },
      { label: 'All Integrations (Current + Future)', included: true },
      { label: 'Advanced AI Test Generation', included: true, note: '*' },
      { label: 'Team Collaboration (up to 2 members)', included: true },
      { label: 'Priority Support & Updates', included: true },
    ],
    note: 'Only 67 spots left! Regular price will be $25/month.',
    buttonText: 'Active Plan',
    isActive: true,
  },
];

export default function SubscriptionPlans() {
  return (
    <div>
      <div className="flex items-center justify-between border-b p-3">
        <div className="flex items-center gap-2">
          {/* Back Icon or X Icon */}
          <button className="rounded-full p-1 hover:bg-muted">
            <ArrowLeftIcon className="w-5 h-5" />
          </button>
          <h1 className="text-md font-semibold relative">Subscription Plan</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 max-w-6xl px-4 mx-auto">
        {plans.map((plan, idx) => (
          <div
            key={idx}
            className={`relative flex flex-col justify-between min-h-[450px] border rounded-xl p-6 transition-shadow ${
              plan.isActive
                ? 'border-blue-500 ring-1 ring-blue-500'
                : 'border-gray-200'
            }`}
          >
            {plan.isActive && (
              <span className="absolute top-0 right-0 bg-blue-500 text-white text-sm font-semibold px-3 py-1 rounded-bl-xl">
                Active Plan
              </span>
            )}
            <div>
              <h3 className="text-xl font-semibold mb-1">
                {plan.title}: {plan.price}
              </h3>
              <ul className="mt-4 space-y-3">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    {feature.included ? (
                      <Check className="text-green-500 w-5 h-5" />
                    ) : (
                      <X className="text-red-500 w-5 h-5" />
                    )}
                    <span>
                      {feature.label}{' '}
                      {feature.note && (
                        <span className="text-red-500">{feature.note}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              {plan.note && (
                <div className="mt-4 p-3 text-sm bg-yellow-50 border border-yellow-200 text-yellow-900 rounded">
                  <strong>Only 67 spots left!</strong> Regular price will be
                  $25/month.
                </div>
              )}
            </div>

            <Button
              variant={
                plan.isActive ? 'outline' : idx === 1 ? 'outline' : 'secondary'
              }
              disabled={plan.isActive}
              className={`mt-6 w-full py-2 rounded-md text-sm font-semibold transition`}
            >
              {plan.buttonText}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
