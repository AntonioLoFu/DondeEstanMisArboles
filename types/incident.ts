export type IncidentStatus = 'pending' | 'validated' | 'rejected' | 'resolved';

export interface Incident {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  lat: number;
  lng: number;
  address: string | null;
  status: IncidentStatus;
  created_at: string;
  updated_at: string;
}

export interface IncidentPhoto {
  id: string;
  incident_id: string;
  storage_path: string;
  position: number;
  created_at: string;
}

export interface IncidentStatusHistory {
  id: string;
  incident_id: string;
  changed_by: string;
  from_status: IncidentStatus | null;
  to_status: IncidentStatus;
  note: string | null;
  created_at: string;
}

export interface Comment {
  id: string;
  incident_id: string;
  user_id: string;
  body: string;
  created_at: string;
}

export interface Vote {
  incident_id: string;
  user_id: string;
  created_at: string;
}

// Tipo enriquecido para el feed y el detalle (joins frecuentes)
export interface IncidentWithDetails extends Incident {
  author: {
    username: string;
    avatar_url: string | null;
  };
  photos: Pick<IncidentPhoto, 'id' | 'storage_path' | 'position'>[];
  vote_count: number;
  has_voted: boolean;
  comment_count: number;
}

// Payload para crear una incidencia (sin campos generados por la BD)
export type CreateIncidentPayload = Pick<
  Incident,
  'title' | 'description' | 'lat' | 'lng' | 'address'
> & {
  photos: string[]; // storage_paths en orden
};
