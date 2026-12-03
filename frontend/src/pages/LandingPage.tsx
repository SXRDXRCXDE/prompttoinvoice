import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  FileDown,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { Badge, Button, Card, CardContent } from '@/components/ui';

const previewItems = [
  { name: 'Brand Guideline', qty: '1', unitPrice: '$1,200', amount: '$1,200' },
  { name: 'Pitch Deck Design', qty: '2', unitPrice: '$500', amount: '$1,000' },
  { name: 'SEO Marketing', qty: '1', unitPrice: '$250', amount: '$250' },
];

const features = [
  {
    icon: <Sparkles className="h-5 w-5 text-brand" />,
    title: 'AI Prompt-to-Invoice',
    description:
      'Describe your project work in plain language and let Gemini structure line items, currency, and payment terms in seconds.',
  },
  {
    icon: <Calculator className="h-5 w-5 text-brand" />,
    title: 'Exact Server-Side Totals',
    description:
      'Every line amount, subtotal, tax rate, and grand total is deterministically verified using fixed-precision decimal math.',
  },
  {
    icon: <FileDown className="h-5 w-5 text-brand" />,
    title: 'Print-Ready PDF Export',
    description:
      'Preview clean branded invoices with your business logo, client details, and payment instructions—ready for PDF download.',
  },
];

export function LandingPage() {
  const user = useAppSelector((state) => state.auth.user);
  const workspacePath = user?.role === 'ADMIN' ? '/admin' : '/dashboard';

  return (
    <div className="bg-surface-page">
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-20">
        <div className="mx-auto max-w-3xl text-center space-y-5">
          <div className="flex justify-center">
            <Badge variant="brand" className="gap-1.5 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Invoice Workspace
            </Badge>
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink-primary leading-[1.12]">
            Turn plain prompts into crisp, client-ready invoices
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-ink-secondary leading-relaxed">
            Describe your deliverables in one sentence, review the structured invoice
            live alongside your client details, and export a polished PDF in seconds.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {user ? (
              <Link to={workspacePath}>
                <Button
                  variant="primary"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Open Workspace
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="lg"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Create Free Account
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign in
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Product preview modeled on the light SaaS invoice workspace */}
        <div className="mt-12 rounded-2xl border border-border-default bg-surface-sidebar/80 p-4 sm:p-6 shadow-preview">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Left column: Prompt & structured summary */}
            <Card className="lg:col-span-5 flex flex-col justify-between">
              <CardContent className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Prompt Input
                  </span>
                  <Badge variant="sent">Gemini Structured</Badge>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface-subtle p-4 text-sm text-ink-secondary leading-relaxed">
                  “Invoice Mazo Studio for 1 Brand Guideline at $1,200, 2 Pitch Deck
                  Designs at $500 each, and 1 SEO Marketing package at $250 with 5% tax.
                  Due Feb 27, 2026.”
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">Invoice Number</span>
                    <span className="font-medium text-ink-primary">#INV-2026-0042</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">Billed To</span>
                    <span className="font-medium text-ink-primary">Mazo Studio</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">Currency & Tax</span>
                    <span className="font-medium text-ink-primary">USD · 5%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Right column: Clean live invoice preview */}
            <Card className="lg:col-span-7 shadow-preview">
              <CardContent className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-ink-primary">Invoice</h2>
                    <p className="text-xs text-ink-muted">
                      Invoice Number #INV-2026-0042
                    </p>
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white">
                    <FileText className="h-4 w-4" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-ink-muted">Billed by</p>
                    <p className="mt-0.5 font-medium text-ink-primary">Clevara Studio</p>
                    <p className="text-ink-muted">708 Lincolnway W, Osceola, IN</p>
                  </div>
                  <div>
                    <p className="text-ink-muted">Billed to</p>
                    <p className="mt-0.5 font-medium text-ink-primary">Mazo Studio</p>
                    <p className="text-ink-muted">2466 Jacksboro Hwy, Fort Worth, TX</p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-lg border border-border-subtle">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-subtle text-ink-muted border-b border-border-subtle">
                      <tr>
                        <th className="px-3 py-2 font-medium">Items</th>
                        <th className="px-3 py-2 font-medium text-right">Qty</th>
                        <th className="px-3 py-2 font-medium text-right">Unit Price</th>
                        <th className="px-3 py-2 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {previewItems.map((item) => (
                        <tr key={item.name}>
                          <td className="px-3 py-2.5 text-ink-primary font-medium">
                            {item.name}
                          </td>
                          <td className="px-3 py-2.5 text-right text-ink-secondary">
                            {item.qty}
                          </td>
                          <td className="px-3 py-2.5 text-right text-ink-secondary">
                            {item.unitPrice}
                          </td>
                          <td className="px-3 py-2.5 text-right font-medium text-ink-primary">
                            {item.amount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col items-end space-y-1 text-xs pt-1">
                  <div className="flex w-48 justify-between text-ink-secondary">
                    <span>Subtotal</span>
                    <span>$2,450.00</span>
                  </div>
                  <div className="flex w-48 justify-between text-ink-secondary">
                    <span>Tax (5%)</span>
                    <span>$122.50</span>
                  </div>
                  <div className="flex w-48 justify-between border-t border-border-subtle pt-1.5 text-sm font-semibold text-ink-primary">
                    <span>Grand Total</span>
                    <span>$2,572.50</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="border-t border-border-subtle bg-surface-subtle/60 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {features.map((feature) => (
              <Card key={feature.title}>
                <CardContent className="space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft">
                    {feature.icon}
                  </div>
                  <h3 className="text-base font-semibold text-ink-primary">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border-subtle py-12">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <h2 className="text-xl font-semibold text-ink-primary">
              Ready to streamline your billing?
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Set up your business profile and generate your first AI invoice in under a minute.
            </p>
          </div>
          <Link to={user ? workspacePath : '/register'}>
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              {user ? 'Open Workspace' : 'Start Free Today'}
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
