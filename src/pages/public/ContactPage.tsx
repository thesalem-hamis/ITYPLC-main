import { Mail, MessageCircle, Phone } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { PageHeader } from '@/components/shared/PageHeader'

// Fill these in when the team approves them. Anything left as null stays hidden.
const contact = {
  kingschat: null as string | null,
  phone: null as string | null,
  email: null as string | null,
}

const startWith = [
  {
    title: 'Your zone',
    body: 'Payment, confirmation of payment, and anything about your zone.',
  },
  {
    title: 'Your church or branch',
    body: 'Your pastor or Teens Coordinator can guide you on who to register with and how your group is attending.',
  },
  {
    title: 'The conference team',
    body: 'Problems with the registration form, or mistakes in the details you submitted.',
  },
]

const channels = [
  {
    label: 'KingsChat',
    value: contact.kingschat,
    href: null as string | null,
    icon: MessageCircle,
  },
  {
    label: 'Phone',
    value: contact.phone,
    href: contact.phone ? `tel:${contact.phone.replace(/\s+/g, '')}` : null,
    icon: Phone,
  },
  {
    label: 'Email',
    value: contact.email,
    href: contact.email ? `mailto:${contact.email}` : null,
    icon: Mail,
  },
]

export default function ContactPage() {
  const available = channels.filter((channel) => channel.value)

  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Need help? Reach out."
        description="Start with your zone. For anything about the website or your registration, reach the conference team."
      />

      <PageContainer className="py-14 sm:py-20">
        <h2 className="text-3xl font-bold sm:text-4xl">Who to talk to first</h2>
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {startWith.map((item, index) => (
            <li
              key={item.title}
              className="rounded-3xl border border-border bg-card p-6 text-card-foreground"
            >
              <span className="font-display text-sm font-bold text-primary">
                0{index + 1}
              </span>
              <h3 className="mt-3 text-xl font-bold">{item.title}</h3>
              <p className="mt-2 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </PageContainer>

      <section className="border-t border-border bg-muted/50">
        <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-bold sm:text-4xl">The conference team</h2>
            <p className="mt-4 text-muted-foreground">
              When you write, include your full name, your zone and the phone
              number you registered with.
            </p>
          </div>

          {available.length > 0 ? (
            <ul className="space-y-3">
              {available.map(({ label, value, href, icon: Icon }) => {
                const content = (
                  <>
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                      <Icon size={20} strokeWidth={1.8} aria-hidden />
                    </span>
                    <span>
                      <span className="block text-xs font-medium tracking-wider text-muted-foreground uppercase">
                        {label}
                      </span>
                      <span className="block font-display text-lg font-bold">
                        {value}
                      </span>
                    </span>
                  </>
                )

                return (
                  <li key={label}>
                    {href ? (
                      <a
                        href={href}
                        className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 transition-colors hover:border-primary"
                      >
                        {content}
                      </a>
                    ) : (
                      <div className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5">
                        {content}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="rounded-3xl border border-dashed border-border bg-card p-8">
              <h3 className="text-xl font-bold">Contact details are coming.</h3>
              <p className="mt-2 text-muted-foreground">
                They will be published here soon. For now, speak to your zone,
                your pastor or your Teens Coordinator.
              </p>
            </div>
          )}
        </PageContainer>
      </section>
    </>
  )
}
