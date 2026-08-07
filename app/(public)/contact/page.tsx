import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';

export default function ContactPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="flex gap-14 px-12 py-16">
        <div className="flex-1">
          <h1 className="font-serif text-4xl text-navy">Get in Touch</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-navy/75">
            Whether you&apos;re buying, selling, or just exploring the market — our team is here to help, quietly and without pressure.
          </p>
          <div className="my-8 h-px w-20 bg-sand" />
          <div className="flex flex-col gap-3.5 text-sm leading-relaxed text-navy">
            <div><span className="opacity-50">Office</span><br />43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur</div>
            <div><span className="opacity-50">Phone</span><br />+6017 - 626 9399</div>
            <div><span className="opacity-50">Email</span><br />support@housus.co</div>
          </div>
        </div>
        <div className="flex-1">
          <div className="rounded-md border border-stone p-7 shadow-sm">
            <div className="mb-4 text-sm font-medium text-navy">Send us a message</div>
            <LeadForm submitLabel="Send message →" />
          </div>
        </div>
      </div>
    </div>
  );
}
