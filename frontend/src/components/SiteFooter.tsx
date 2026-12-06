import { FooterSection } from "@/components/ui/footer-section";

export function SiteFooter({ onStartAssessment }: { onStartAssessment: () => void }) {
  return <FooterSection onStartAssessment={onStartAssessment} />;
}
