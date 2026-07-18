export interface Failure {
  id?: number;
  ticket_id: string;
  location_id?: string;
  location?: string;
  created_on?: Date;
  resolved_date?: Date;
  oss_duration?: string;
  mttr?: string;
  sla_status: 'within' | 'breached';
  resolution_notes?: string;
  clears?: string;
  cluster?: string;
  region?: string;
  noc_resource?: string;
  gap?: string;
  scope?: string;
  msp_comments?: string;
  accept_deny?: string;
  region_cvl?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface FailureQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sla_status?: string;
  region?: string;
  cluster?: string;
  gap?: string;
  scope?: string;
  accept_deny?: string;
  noc_resource?: string;
  region_cvl?: string;
  start_date?: string;
  end_date?: string;
  sort?: string;
  sort_field?: string;
}
