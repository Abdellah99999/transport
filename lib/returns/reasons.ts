/**
 * Référentiel codifié des motifs de retours standard COD Maroc
 */

export interface ReturnReason {
  code: string
  label_fr: string
  label_ar: string
  category: "client" | "address" | "package" | "logistics"
  default_action: "reschedule" | "return_to_sender" | "refund" | "inspection"
  requires_photo: boolean
}

export const RETURN_REASONS: ReturnReason[] = [
  {
    code: "refus_client",
    label_fr: "Refus du client (Changement d'avis / Non conforme)",
    label_ar: "رفض الزبون (تغيير الرأي / غير مطابق)",
    category: "client",
    default_action: "return_to_sender",
    requires_photo: false,
  },
  {
    code: "injoignable_definitive",
    label_fr: "Client injoignable après 5 tentatives",
    label_ar: "الزبون لا يجيب بعد 5 محاولات",
    category: "client",
    default_action: "return_to_sender",
    requires_photo: false,
  },
  {
    code: "adresse_incorrecte",
    label_fr: "Adresse erronée / Zone non couverte",
    label_ar: "العنوان غير صحيح / خارج نطاق التغطية",
    category: "address",
    default_action: "reschedule",
    requires_photo: false,
  },
  {
    code: "colis_endommage",
    label_fr: "Colis endommagé ou détérioré",
    label_ar: "طرد تالف أو متضرر",
    category: "package",
    default_action: "inspection",
    requires_photo: true,
  },
  {
    code: "demande_report_client",
    label_fr: "Report de livraison demandé par le client",
    label_ar: "طلب تأجيل التسليم من طرف الزبون",
    category: "client",
    default_action: "reschedule",
    requires_photo: false,
  },
  {
    code: "autre",
    label_fr: "Autre motif spécifique",
    label_ar: "سبب آخر محدد",
    category: "logistics",
    default_action: "inspection",
    requires_photo: false,
  },
]
