export interface Customer {
  id: string;
  customerCode: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  gstOrPanRef?: string;
  serviceCategory: string;
  customerStageId: string;
  assignedToId: string | null;
  assignedToName: string | null;
  sourceLeadId: string | null;
  portalEnabled: boolean;
  internalNotesSummary: string;
  convertedAt: string;
  updatedAt: string;
}
