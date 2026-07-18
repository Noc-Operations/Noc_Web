export interface Site {
  id?: number;
  physical_id: string;
  site_id?: string;
  site_name?: string;
  power_sources?: string;
  technologies?: string;
  cvl_region?: string;
  technician1?: string;
  technician2?: string;
  supervisor?: string;
  latitude?: number;
  longitude?: number;
  classification?: string;
  region?: string;
  msp?: string;
  sfc_fe?: string;
  sfc_fe_phone?: string;
  handover_date?: Date;
  remarks?: string;
  created_at?: Date;
  updated_at?: Date;
}
