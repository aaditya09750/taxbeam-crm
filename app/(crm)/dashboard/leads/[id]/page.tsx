import { LeadProfileContent } from "@/components/modules/leads";

interface LeadDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function LeadDetailPage({ params }: LeadDetailPageProps) {
  const { id } = await params;
  return <LeadProfileContent leadId={id} />;
}
