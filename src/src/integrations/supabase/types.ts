export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_email: string | null
          after_data: Json | null
          before_data: Json | null
          created_at: string
          entity_id: string
          entity_table: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id: string
          entity_table: string
          id?: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id?: string
          entity_table?: string
          id?: string
        }
        Relationships: []
      }
      admin_client_interactions: {
        Row: {
          channel: string
          client_id: string
          created_at: string
          id: string
          occurred_at: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          client_id: string
          created_at?: string
          id?: string
          occurred_at?: string
          summary: string
        }
        Update: {
          channel?: string
          client_id?: string
          created_at?: string
          id?: string
          occurred_at?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_client_interactions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "admin_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_clients: {
        Row: {
          city: string | null
          client_type: string
          company: string | null
          country: string | null
          created_at: string
          custom_source: string | null
          email: string | null
          full_name: string
          id: string
          last_contact_at: string | null
          merged_into: string | null
          notes: string | null
          phone: string | null
          registration_type: string
          source: string
          status: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          client_type?: string
          company?: string | null
          country?: string | null
          created_at?: string
          custom_source?: string | null
          email?: string | null
          full_name: string
          id?: string
          last_contact_at?: string | null
          merged_into?: string | null
          notes?: string | null
          phone?: string | null
          registration_type?: string
          source?: string
          status?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          city?: string | null
          client_type?: string
          company?: string | null
          country?: string | null
          created_at?: string
          custom_source?: string | null
          email?: string | null
          full_name?: string
          id?: string
          last_contact_at?: string | null
          merged_into?: string | null
          notes?: string | null
          phone?: string | null
          registration_type?: string
          source?: string
          status?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_clients_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "admin_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_control_history: {
        Row: {
          action: string
          after_data: Json | null
          before_data: Json | null
          created_at: string
          id: string
          record_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          action: string
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          record_id: string
          summary: string
        }
        Update: {
          action?: string
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          record_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_control_history_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "admin_control_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_control_history_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "jp_public_content"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_control_records: {
        Row: {
          accepted_at: string | null
          accepted_snapshot: Json | null
          amount: number | null
          archived_at: string | null
          booking_status: string | null
          cancellation_responsible: string | null
          client_id: string | null
          created_at: string
          currency: string
          event_date: string | null
          event_status: string | null
          financial_status: string | null
          id: string
          is_public: boolean
          original_event_date: string | null
          payload: NonNullable<Json>
          related_id: string | null
          reschedule_count: number
          resolution: string | null
          resource: string
          sort_order: number
          status: string
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_snapshot?: Json | null
          amount?: number | null
          archived_at?: string | null
          booking_status?: string | null
          cancellation_responsible?: string | null
          client_id?: string | null
          created_at?: string
          currency?: string
          event_date?: string | null
          event_status?: string | null
          financial_status?: string | null
          id?: string
          is_public?: boolean
          original_event_date?: string | null
          payload?: NonNullable<Json>
          related_id?: string | null
          reschedule_count?: number
          resolution?: string | null
          resource: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          accepted_at?: string | null
          accepted_snapshot?: Json | null
          amount?: number | null
          archived_at?: string | null
          booking_status?: string | null
          cancellation_responsible?: string | null
          client_id?: string | null
          created_at?: string
          currency?: string
          event_date?: string | null
          event_status?: string | null
          financial_status?: string | null
          id?: string
          is_public?: boolean
          original_event_date?: string | null
          payload?: NonNullable<Json>
          related_id?: string | null
          reschedule_count?: number
          resolution?: string | null
          resource?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "admin_control_records_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "admin_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_control_records_related_id_fkey"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "admin_control_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_control_records_related_id_fkey"
            columns: ["related_id"]
            isOneToOne: false
            referencedRelation: "jp_public_content"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_money_movements: {
        Row: {
          amount: number
          booking_id: string | null
          client_id: string | null
          created_at: string
          currency: string
          evidence_url: string | null
          id: string
          movement_type: string
          notes: string | null
          occurred_at: string
          reference: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id?: string | null
          client_id?: string | null
          created_at?: string
          currency?: string
          evidence_url?: string | null
          id?: string
          movement_type: string
          notes?: string | null
          occurred_at?: string
          reference?: string | null
        }
        Update: {
          amount?: number
          booking_id?: string | null
          client_id?: string | null
          created_at?: string
          currency?: string
          evidence_url?: string | null
          id?: string
          movement_type?: string
          notes?: string | null
          occurred_at?: string
          reference?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_money_movements_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "admin_control_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_money_movements_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "jp_public_content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_money_movements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "admin_clients"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          read: boolean
          ref_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          read?: boolean
          ref_id?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read?: boolean
          ref_id?: string | null
          title?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          admin_notes: string | null
          consent: boolean
          created_at: string
          email: string | null
          id: string
          idempotency_key: string | null
          message: string
          name: string
          read_at: string | null
          status: string
          visitor_id: string | null
          whatsapp: string | null
          whatsapp_sent: boolean
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          consent?: boolean
          created_at?: string
          email?: string | null
          id?: string
          idempotency_key?: string | null
          message?: string
          name: string
          read_at?: string | null
          status?: string
          visitor_id?: string | null
          whatsapp?: string | null
          whatsapp_sent?: boolean
        }
        Update: {
          admin_notes?: string | null
          consent?: boolean
          created_at?: string
          email?: string | null
          id?: string
          idempotency_key?: string | null
          message?: string
          name?: string
          read_at?: string | null
          status?: string
          visitor_id?: string | null
          whatsapp?: string | null
          whatsapp_sent?: boolean
        }
        Relationships: []
      }
      contract_requests: {
        Row: {
          address: string
          admin_notes: string | null
          attendees: string | null
          budget_total: number | null
          city: string
          company: string | null
          consent: boolean
          country: string
          created_at: string
          department: string
          duration: string
          email: string | null
          event_date: string
          event_type: string
          id: string
          name: string
          notes: string | null
          quote_amount: number | null
          read_at: string | null
          start_time: string
          status: string
          tariff: string | null
          venue: string
          visitor_id: string | null
          whatsapp: string
          whatsapp_sent: boolean
        }
        ComputedFields: never
        Insert: {
          address: string
          admin_notes?: string | null
          attendees?: string | null
          budget_total?: number | null
          city: string
          company?: string | null
          consent?: boolean
          country: string
          created_at?: string
          department: string
          duration: string
          email?: string | null
          event_date: string
          event_type: string
          id?: string
          name: string
          notes?: string | null
          quote_amount?: number | null
          read_at?: string | null
          start_time: string
          status?: string
          tariff?: string | null
          venue: string
          visitor_id?: string | null
          whatsapp: string
          whatsapp_sent?: boolean
        }
        Update: {
          address?: string
          admin_notes?: string | null
          attendees?: string | null
          budget_total?: number | null
          city?: string
          company?: string | null
          consent?: boolean
          country?: string
          created_at?: string
          department?: string
          duration?: string
          email?: string | null
          event_date?: string
          event_type?: string
          id?: string
          name?: string
          notes?: string | null
          quote_amount?: number | null
          read_at?: string | null
          start_time?: string
          status?: string
          tariff?: string | null
          venue?: string
          visitor_id?: string | null
          whatsapp?: string
          whatsapp_sent?: boolean
        }
        Relationships: []
      }
      site_events: {
        Row: {
          created_at: string
          event: string
          id: string
          label: string | null
          path: string | null
          session_id: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          id?: string
          label?: string | null
          path?: string | null
          session_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          label?: string | null
          path?: string | null
          session_id?: string
          visitor_id?: string
        }
        Relationships: []
      }
      site_visits: {
        Row: {
          browser: string | null
          city: string | null
          country: string | null
          created_at: string
          device: string | null
          id: string
          language: string | null
          os: string | null
          path: string
          referrer: string | null
          referrer_host: string | null
          screen_w: number | null
          session_id: string
          source: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          id?: string
          language?: string | null
          os?: string | null
          path?: string
          referrer?: string | null
          referrer_host?: string | null
          screen_w?: number | null
          session_id: string
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitor_id: string
        }
        Update: {
          browser?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          device?: string | null
          id?: string
          language?: string | null
          os?: string | null
          path?: string
          referrer?: string | null
          referrer_host?: string | null
          screen_w?: number | null
          session_id?: string
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      store_activations: {
        Row: {
          created_at: string
          id: string
          key_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_activations_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "store_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      store_admin_log: {
        Row: {
          accion: string
          created_at: string
          elemento: string
          id: string
          resultado: string
        }
        ComputedFields: never
        Insert: {
          accion: string
          created_at?: string
          elemento?: string
          id?: string
          resultado: string
        }
        Update: {
          accion?: string
          created_at?: string
          elemento?: string
          id?: string
          resultado?: string
        }
        Relationships: []
      }
      store_collection_items: {
        Row: {
          collection_id: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          product_id: string
          sort_order?: number
        }
        Update: {
          collection_id?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_collection_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_downloads: {
        Row: {
          created_at: string
          file_id: string | null
          id: string
          key_id: string | null
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_id?: string | null
          id?: string
          key_id?: string | null
          product_id: string
        }
        Update: {
          created_at?: string
          file_id?: string | null
          id?: string
          key_id?: string | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_downloads_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "store_files"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_downloads_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "store_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_downloads_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_files: {
        Row: {
          bytes: number | null
          created_at: string
          file_name: string
          format: string | null
          id: string
          product_id: string
          sha256: string | null
          sort_order: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          bytes?: number | null
          created_at?: string
          file_name: string
          format?: string | null
          id?: string
          product_id: string
          sha256?: string | null
          sort_order?: number
          storage_path: string
        }
        Update: {
          bytes?: number | null
          created_at?: string
          file_name?: string
          format?: string | null
          id?: string
          product_id?: string
          sha256?: string | null
          sort_order?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_files_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_gate_requirements: {
        Row: {
          action: string
          id: string
          network: string
          product_id: string
          sort_order: number
          target_url: string
        }
        ComputedFields: never
        Insert: {
          action: string
          id?: string
          network: string
          product_id: string
          sort_order?: number
          target_url: string
        }
        Update: {
          action?: string
          id?: string
          network?: string
          product_id?: string
          sort_order?: number
          target_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_gate_requirements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_key_products: {
        Row: {
          key_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          key_id: string
          product_id: string
        }
        Update: {
          key_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_key_products_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "store_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_key_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_keys: {
        Row: {
          code_hash: string
          code_last4: string
          created_at: string
          expires_at: string | null
          id: string
          label: string | null
          max_uses: number | null
          revoked_at: string | null
          status: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          code_last4: string
          created_at?: string
          expires_at?: string | null
          id?: string
          label?: string | null
          max_uses?: number | null
          revoked_at?: string | null
          status?: string
          uses?: number
        }
        Update: {
          code_hash?: string
          code_last4?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          label?: string | null
          max_uses?: number | null
          revoked_at?: string | null
          status?: string
          uses?: number
        }
        Relationships: []
      }
      store_product_meta: {
        Row: {
          artista: string
          etiquetas: string
          lanzamiento: string | null
          product_id: string
          promo: string
          resumen: string
        }
        ComputedFields: never
        Insert: {
          artista?: string
          etiquetas?: string
          lanzamiento?: string | null
          product_id: string
          promo?: string
          resumen?: string
        }
        Update: {
          artista?: string
          etiquetas?: string
          lanzamiento?: string | null
          product_id?: string
          promo?: string
          resumen?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_product_meta_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          access: string
          cover_path: string | null
          created_at: string
          description: string | null
          featured: boolean
          id: string
          kind: string
          preview_path: string | null
          published_at: string | null
          slug: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access?: string
          cover_path?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          kind: string
          preview_path?: string | null
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          access?: string
          cover_path?: string | null
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          kind?: string
          preview_path?: string | null
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_requests: {
        Row: {
          admin_note: string | null
          contact: string
          created_at: string
          evidence: NonNullable<Json>
          id: string
          key_id: string | null
          kind: string
          message: string | null
          name: string
          product_id: string
          reviewed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          contact: string
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          key_id?: string | null
          kind: string
          message?: string | null
          name: string
          product_id: string
          reviewed_at?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          contact?: string
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          key_id?: string | null
          kind?: string
          message?: string | null
          name?: string
          product_id?: string
          reviewed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_requests_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "store_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_requests_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          borrador: NonNullable<Json>
          id: number
          publicado: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          borrador?: NonNullable<Json>
          id?: number
          publicado?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          borrador?: NonNullable<Json>
          id?: number
          publicado?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      jp_public_content: {
        Row: {
          amount: number | null
          currency: string | null
          event_date: string | null
          id: string | null
          is_public: boolean | null
          payload: Json | null
          resource: string | null
          sort_order: number | null
          status: string | null
          title: string | null
          updated_at: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          currency?: string | null
          event_date?: string | null
          id?: string | null
          is_public?: boolean | null
          payload?: Json | null
          resource?: string | null
          sort_order?: number | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
          version?: number | null
        }
        Update: {
          amount?: number | null
          currency?: string | null
          event_date?: string | null
          id?: string | null
          is_public?: boolean | null
          payload?: Json | null
          resource?: string | null
          sort_order?: number | null
          status?: string | null
          title?: string | null
          updated_at?: string | null
          version?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_add_client_interaction: {
        Args: {
          p_channel: string
          p_client_id: string
          p_occurred_at?: string
          p_summary: string
        }
        Returns: string
      }
      admin_merge_clients: {
        Args: { p_keep_id: string; p_merge_id: string }
        Returns: Json
      }
      admin_register_refund_paid: {
        Args: {
          p_amount: number
          p_booking_id: string
          p_evidence_url: string
          p_notes: string
          p_occurred_at?: string
          p_reference: string
        }
        Returns: Json
      }
      admin_resolve_booking_incident: {
        Args: {
          p_action: string
          p_booking_id: string
          p_evidence_url?: string
          p_new_event_date?: string
          p_reason: string
          p_resolution?: string
          p_responsible: string
        }
        Returns: Json
      }
      admin_retain_client_deposit: {
        Args: {
          p_amount: number
          p_booking_id: string
          p_notes: string
          p_reference: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
