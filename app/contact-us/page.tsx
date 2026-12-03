import Footer from "@/components/Footer";
import { AffiliateDistributedSections } from "@/components/RandomAffiliateBanner";

export default function ContactPage() {
    const sections = [
        <div key="contact-intro" className="space-y-3">
            <h1 className="text-xs font-semibold text-emerald-100/90 mb-2">Contact Us</h1>
            <p className="text-[11px] sm:text-xs leading-normal text-gray-600">
                We value your feedback and are here to assist with any inquiries.
            </p>
        </div>,
        <div key="contact-card" className="bg-white p-4 rounded-lg border border-gray-200">
            <h2 className="text-xs font-semibold text-emerald-100/90 mb-2">Get in Touch</h2>
            <p className="text-[11px] sm:text-xs leading-normal text-gray-600 mb-2">
                For support, partnerships, or general questions, please email us directly:
            </p>
            <a href="mailto:support@bookiesmasters.com" className="text-teal-400 font-semibold text-[11px] sm:text-xs hover:underline">
                support@bookiesmasters.com
            </a>
        </div>,
    ];

    return (
        <AffiliateDistributedSections
            seedKey="contact-us"
            className="w-full md:max-w-2xl lg:max-w-2xl mx-auto px-1 sm:px-4 md:px-4 pt-2 pb-4 font-sans text-gray-700"
            sectionsClassName="space-y-3"
            preFooterClassName="w-full mt-6"
            sections={sections}
            footer={<Footer />}
        />
    );
}
